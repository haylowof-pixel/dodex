// Vérifie les données écrites à la main contre DofusDB. À lancer avant chaque publication.
// Code de sortie 1 : une référence est fausse, ou DofusDB n'a pas répondu (rien n'est vérifié).
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const BASE = 'https://api.dofusdb.fr';

function loadData() {
  const contents = `
    export * from './data/metaStuffs';
    export { DUNGEON_BOSSES } from './data/dungeons';
    export { DOFUS_ROADMAPS } from './data/roadmaps';
    export { PROGRESSION_GUIDES } from './data/progressionGuides';
    export { elementNote, computeBuildStats, investFor } from './utils/buildStats';
    export { fetchItemsBatch, fetchItemSetsBatch } from './services/dofusdb';
  `;
  const { outputFiles } = esbuild.buildSync({
    stdin: { contents, resolveDir: path.join(root, 'src'), loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
  });
  const bundle = new Module('data');
  bundle.paths = Module._nodeModulePaths(root);
  bundle._compile(outputFiles[0].text, path.join(root, 'data.cjs'));
  return bundle.exports;
}

async function byIds(kind, ids, select) {
  const found = new Map();
  const unique = [...new Set(ids)];
  for (let i = 0; i < unique.length; i += 50) {
    const query = unique.slice(i, i + 50).map((id) => `id[$in][]=${id}`).join('&');
    const res = await fetch(`${BASE}/${kind}?${query}&$limit=50${select}`, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`DofusDB HTTP ${res.status}`);
    for (const row of (await res.json()).data) found.set(row.id, row);
  }
  return found;
}

const clean = (name) => String(name || '').replace(/[’`]/g, "'").replace(/œ/g, 'oe').trim().toLowerCase();

async function main() {
  // Le service DofusDB de l'app utilise le navigateur : ces deux objets suffisent sous Node.
  globalThis.window = { dispatchEvent() {} };
  const data = loadData();
  const errors = [];
  const warnings = [];

  // 1. Objets des stuffs calculés.
  const refs = [];
  for (const stuff of data.META_STUFFS) {
    for (const item of stuff.items) refs.push({ ...item, where: stuff.id, types: data.SLOT_TYPE_IDS[item.slot] });
    for (const dofus of stuff.dofusSlots) refs.push({ ...dofus, where: stuff.id, types: [23, 151, 217] });
  }

  const items = await byIds('items', refs.map((r) => r.dofusdbId), '&$select[]=id&$select[]=name&$select[]=level&$select[]=typeId');
  for (const ref of refs) {
    const real = items.get(ref.dofusdbId);
    const label = `${ref.where} : « ${ref.name} » (#${ref.dofusdbId})`;
    if (!real) { errors.push(`${label} n'existe pas`); continue; }
    // Les Dofus sont écrits sous un nom court (« Remueur », « Nomade »).
    const short = ref.types?.includes(23) && clean(real.name?.fr).includes(clean(ref.name));
    if (clean(real.name?.fr) !== clean(ref.name) && !short) errors.push(`${label} s'appelle « ${real.name?.fr} »`);
    if (ref.level !== undefined && ref.level !== real.level) errors.push(`${label} : niveau ${ref.level}, en jeu ${real.level}`);
    if (ref.types && !ref.types.includes(real.typeId)) errors.push(`${label} ne va pas dans cet emplacement (type ${real.typeId})`);
  }

  // 2. Quêtes des guides.
  const quests = [];
  for (const guide of [...data.DOFUS_ROADMAPS, ...data.PROGRESSION_GUIDES]) {
    for (const phase of guide.phases ?? []) {
      for (const quest of phase.quests ?? []) if (quest.dofusdbId) quests.push({ ...quest, guide: guide.id });
    }
  }
  if (!quests.length) errors.push('aucune quête trouvée dans les guides : le contrôle ne lit plus les données');
  const realQuests = await byIds('quests', quests.map((q) => q.dofusdbId), '&$select[]=id&$select[]=name');
  for (const quest of quests) {
    if (!realQuests.has(quest.dofusdbId)) errors.push(`guide ${quest.guide} : quête #${quest.dofusdbId} inexistante`);
  }

  // 3. Fiches de boss : nom, niveau, position de l'entrée et liste exacte des succès.
  const bosses = data.DUNGEON_BOSSES;
  const dungeons = await byIds('dungeons', bosses.map((b) => b.dungeonId), '');
  const entrances = await byIds('map-positions', [...dungeons.values()].map((d) => d.entranceMapId), '');
  const worlds = await byIds('worlds', [...entrances.values()].map((m) => m.worldMap).filter((id) => id > 1), '');
  const achievements = await byIds('achievements', [...dungeons.values()].flatMap((d) => d.achievements), '');
  for (const boss of bosses) {
    const real = dungeons.get(boss.dungeonId);
    if (!real) { errors.push(`boss ${boss.id} : donjon #${boss.dungeonId} inexistant`); continue; }
    if (clean(real.name.fr) !== clean(boss.dungeonName)) errors.push(`boss ${boss.id} : le donjon s'appelle « ${real.name.fr} »`);
    if (real.optimalPlayerLevel !== boss.level) errors.push(`boss ${boss.id} : niveau ${boss.level}, en jeu ${real.optimalPlayerLevel}`);
    const map = entrances.get(real.entranceMapId);
    const at = boss.inside ?? boss.entrance;
    if (!map) errors.push(`boss ${boss.id} : carte d'entrée introuvable`);
    else {
      if (map.posX !== at.x || map.posY !== at.y) errors.push(`boss ${boss.id} : entrée [${at.x},${at.y}], en jeu [${map.posX},${map.posY}]`);
      const world = worlds.get(map.worldMap)?.name.fr;
      if (clean(world) !== clean(boss.inside?.map)) errors.push(`boss ${boss.id} : carte « ${boss.inside?.map ?? 'principale'} », en jeu « ${world ?? 'principale'} »`);
    }
    const written = boss.achievements.map((a) => Number(a.id.replace('live-ach-', '')));
    if ([...written].sort().join() !== [...real.achievements].sort().join()) errors.push(`boss ${boss.id} : la liste des succès diffère de DofusDB`);
    for (const ach of boss.achievements) {
      const name = clean(achievements.get(Number(ach.id.replace('live-ach-', '')))?.name.fr);
      const label = ach.kind === 'Spécial' ? 'spécial' : clean(ach.name).replace(/ !$/, '');
      if (ach.kind !== 'Victoire' && !name.includes(`(${label})`)) errors.push(`boss ${boss.id} : succès ${ach.id} « ${ach.name} », en jeu « ${name} »`);
    }
  }

  // 4. Avertissements : le stuff existe mais n'est pas jouable ou pas ce qu'il annonce.
  const details = await data.fetchItemsBatch(refs.map((r) => r.dofusdbId));
  if (refs.some((r) => !details.has(r.dofusdbId))) warnings.push('certains objets n’ont pas pu être relus : conditions non vérifiées');
  const sets = await data.fetchItemSetsBatch([...details.values()].map((d) => d.itemSetId).filter((id) => id > 0));
  if (!errors.length) {
    for (const stuff of data.META_STUFFS) {
      const stats = data.computeBuildStats(
        { level: data.requiredLevel(stuff), items: stuff.items, dofus: stuff.dofusSlots, parcho: true, investElement: data.investFor(stuff, details) },
        details, sets,
      );
      for (const warning of stats.warnings) errors.push(`${stuff.id} : ${warning} (relancer scripts/build-stuffs.cjs)`);
      const note = data.elementNote(stuff, details);
      if (note) warnings.push(`${stuff.id} : ${note}`);
    }
  }

  console.log(`${data.META_STUFFS.length} stuffs, ${refs.length} objets, ${quests.length} quêtes et ${bosses.length} fiches de boss vérifiés.`);
  warnings.forEach((w) => console.log(`  à corriger : ${w}`));
  errors.forEach((e) => console.error(`  ERREUR : ${e}`));
  if (errors.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`Contrôle impossible : ${error.message}`);
  process.exitCode = 1;
});
