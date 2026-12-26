// Calcule les stuffs du catalogue à partir des objets réels de DofusDB et écrit src/data/computedStuffs.json.
//
// Pour chaque niveau et chaque élément, un recuit simulé cherche l'équipement (10 objets + 6 Dofus/trophées)
// qui a le meilleur score : dégâts par tour, puis vie et résistances, PM et portée. Bonus de panoplie et
// conditions des objets sont comptés. Jets maximum, caractéristiques parcheminées à 100, aucun exo.
// Un stuff qui ne remplit pas toutes ses conditions fait échouer le script : rien n'est écrit.
//
// À relancer après une mise à jour du jeu : node scripts/build-stuffs.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

const root = path.join(__dirname, '..');
const target = path.join(root, 'src/data/computedStuffs.json');
const API = 'https://api.dofusdb.fr';

const SLOTS = [
  ['Coiffe', [16]], ['Cape', [17]], ['Amulette', [1]], ['Anneau 1', [9]], ['Anneau 2', [9]], ['Ceinture', [10]], ['Bottes', [11]],
  ['Arme', [2, 3, 4, 5, 6, 7, 8, 19, 20, 21, 22, 114, 271]], ['Bouclier', [82]], ['Familier', [18, 121, 331, 332, 333]],
];
const TROPHY = 151;
const DOFUS = 23;
const LEVELS = [20, 40, 60, 80, 100, 120, 140, 160, 180, 200];
const ELEMENTS = ['Terre', 'Feu', 'Eau', 'Air'];
const JOBS = LEVELS.flatMap((level) => [
  ...ELEMENTS,
  ...(level >= 160 ? ['Multi'] : []),
  ...(level >= 100 ? ['Tank'] : []),
].flatMap((element) => [
  { level, element, dofus: false },
  ...(level >= 180 ? [{ level, element, dofus: true }] : []),
]));

// Caractéristiques DofusDB utiles au score, rangées dans un tableau pour aller vite.
const PA = 0, PM = 1, PO = 2, VIT = 3, STR = 4, INT = 5, CHA = 6, AGI = 7, PUI = 8, CRI = 9, DOC = 10, DO = 11;
const KEYS = [1, 23, 19, 11, 10, 15, 13, 14, 25, 18, 86, 16, 88, 89, 90, 91, 123, 120, 125, 33, 34, 35, 36, 37, 12];
const N = KEYS.length;
const INDEX = Object.fromEntries(KEYS.map((k, i) => [k, i]));
const ELEMENT_STATS = { Terre: [[STR], [INDEX[88]]], Feu: [[INT], [INDEX[89]]], Eau: [[CHA], [INDEX[90]]], Air: [[AGI], [INDEX[91]]] };
ELEMENT_STATS.Multi = ELEMENT_STATS.Tank = [[STR, INT, CHA, AGI], [INDEX[88], INDEX[89], INDEX[90], INDEX[91]]];

const toVector = (stats) => {
  const v = new Float64Array(N);
  for (const k in stats) if (k in INDEX) v[INDEX[k]] = stats[k];
  return v;
};

/** Condition DofusDB → test. Une condition inconnue (quête, alignement…) est comptée comme non remplie. */
function parseCondition(text) {
  if (!text) return null;
  const stats = { P: PA, M: PM, S: STR, I: INT, C: CHA, A: AGI, V: VIT, W: INDEX[12] };
  let i = 0;
  const atom = () => {
    if (text[i] === '(') { i++; const inner = or(); i++; return inner; }
    let s = '';
    while (i < text.length && !'&|()'.includes(text[i])) s += text[i++];
    let m = s.match(/^C([PMSICAWV])([<>])(\d+)$/);
    if (m) {
      const [k, limit, cap] = [stats[m[1]], Number(m[3]), m[1] === 'P' ? 12 : m[1] === 'M' ? 6 : Infinity];
      return m[2] === '<' ? (t) => Math.min(cap, t[k]) < limit : (t) => Math.min(cap, t[k]) > limit;
    }
    m = s.match(/^pk<(\d+)$/i); // nombre de bonus de panoplie actifs
    if (m) return (_t, bonuses) => bonuses < Number(m[1]);
    m = s.match(/^PL([<>])(\d+)$/);
    if (m) return m[1] === '<' ? (_t, _b, level) => level < Number(m[2]) : (_t, _b, level) => level > Number(m[2]);
    return () => false;
  };
  const chain = (sign, next, join) => () => {
    let left = next();
    while (text[i] === sign) { i++; left = join(left, next()); }
    return left;
  };
  const and = chain('&', atom, (a, b) => (t, p, l) => a(t, p, l) && b(t, p, l));
  const or = chain('|', and, (a, b) => (t, p, l) => a(t, p, l) || b(t, p, l));
  return or();
}

const mean = (t, keys) => keys.reduce((sum, k) => sum + t[k], 0) / keys.length;

function evaluate(worn, { level, element }, setBonus) {
  const t = new Float64Array(N);
  t[PA] = level >= 100 ? 7 : 6; t[PM] = 3; t[VIT] = 55 + (level - 1) * 5;
  for (const k of [STR, INT, CHA, AGI, INDEX[12]]) t[k] = 100;
  const [stats, fixed] = ELEMENT_STATS[element];
  if (element === 'Tank') t[VIT] += level * 5;
  else {
    const invested = Math.min(300, Math.floor(level * 1.5));
    for (const k of stats) t[k] += invested / stats.length;
    t[VIT] += Math.max(0, level * 5 - invested * 2);
  }
  const counts = {};
  for (const it of worn) {
    if (!it) continue;
    for (let i = 0; i < N; i++) t[i] += it.v[i];
    if (it.set) counts[it.set] = (counts[it.set] || 0) + 1;
  }
  let bonuses = 0;
  for (const set in counts) {
    if (counts[set] < 2) continue;
    bonuses += counts[set] - 1;
    const v = setBonus.get(Number(set))?.[counts[set]];
    if (v) for (let i = 0; i < N; i++) t[i] += v[i];
  }
  let broken = 0;
  for (const it of worn) if (it?.condition && !it.condition(t, bonuses, level)) broken++;

  // Sort type : dégâts de base selon le niveau, 10 % de critique, 3,5 PA.
  const base = 6 + level * 0.13;
  const crit = Math.min(1, Math.max(0, (10 + t[CRI]) / 100));
  const power = 1 + Math.max(0, mean(t, stats) + t[PUI]) / 100;
  const flat = t[DO] + mean(t, fixed);
  const hit = ((1 - crit) * (base * power + flat) + crit * (base * 1.2 * power + flat + t[DOC]))
    * (1 + (t[INDEX[123]] + Math.max(t[INDEX[120]], t[INDEX[125]]) * 0.5) / 100);
  const damage = hit * Math.min(12, t[PA]) / 3.5;
  let res = 0;
  for (const k of [33, 34, 35, 36, 37]) res += Math.min(50, t[INDEX[k]]) / 5;
  const life = Math.max(1, t[VIT]) / (1 - res / 100);
  const [wDamage, wLife] = element === 'Tank' ? [0.35, 1] : [1, 0.5];
  return wDamage * Math.log(Math.max(1, damage)) + wLife * Math.log(life)
    + 0.09 * Math.min(6, t[PM]) + 0.03 * Math.min(6, t[PO]) - broken * 3;
}

function solve(job, items, setBonus, seed) {
  const { level } = job;
  const usable = items.filter((i) => i.level <= level);
  const pools = SLOTS.map(([slot, types]) => usable.filter((i) => types.includes(i.type) && (slot === 'Familier' || (i.obtainable && i.level >= level - 100))));
  const charms = usable.filter((i) => (i.type === TROPHY && i.obtainable) || (job.dofus && i.type === DOFUS));
  for (let k = 0; k < 6; k++) pools.push(charms);
  const bySet = new Map();
  pools.slice(0, 10).forEach((pool, slot) => {
    if (slot === 4) return;
    for (const it of pool) if (it.set) bySet.set(it.set, [...(bySet.get(it.set) ?? []), [slot, it]]);
  });
  const sets = [...bySet.values()].filter((l) => l.length > 1);
  const valid = (s) => {
    if ((s[3] && s[3] === s[4]) || (s[7]?.twoHanded && s[8])) return false;
    for (let a = 10; a < 16; a++) for (let b = a + 1; b < 16; b++) if (s[a] && s[a] === s[b]) return false;
    return true;
  };
  const steps = 150000;
  let best = null;
  for (let round = 0; round < 3; round++) {
    // Tirage reproductible (mulberry32) : même données, même résultat.
    let state = (seed * 97 + round * 7919 + 13) | 0;
    const random = () => {
      state = (state + 0x6d2b79f5) | 0;
      let x = Math.imul(state ^ (state >>> 15), 1 | state);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    let worn = pools.map(() => null);
    let current = evaluate(worn, job, setBonus);
    for (let i = 0; i < steps; i++) {
      const heat = 0.12 * Math.pow(0.004 / 0.12, i / steps);
      const next = worn.slice();
      if (sets.length && random() < 0.12) {
        const pieces = sets[Math.floor(random() * sets.length)].slice();
        const wanted = 2 + Math.floor(random() * (pieces.length - 1));
        let ring = 0;
        for (let k = 0; k < wanted; k++) {
          const [[slot, it]] = pieces.splice(Math.floor(random() * pieces.length), 1);
          next[slot === 3 && ring++ ? 4 : slot] = it;
        }
      } else {
        const slot = Math.floor(random() * 16);
        if (!pools[slot].length) continue;
        next[slot] = random() < 0.02 ? null : pools[slot][Math.floor(random() * pools[slot].length)];
      }
      if (!valid(next)) continue;
      const score = evaluate(next, job, setBonus);
      if (score > current || random() < Math.exp((score - current) / heat)) {
        worn = next; current = score;
        if (!best || score > best.score) best = { score, worn: next };
      }
    }
  }
  return best;
}

if (!isMainThread) {
  const setBonus = new Map(workerData.sets.map((s) => [s.id, Object.fromEntries(Object.entries(s.bonusesByCount).map(([n, b]) => [n, toVector(b.numericStats)]))]));
  const items = workerData.items.map((i) => ({ ...i, v: toVector(i.stats), condition: parseCondition(i.conditionText) }));
  parentPort.on('message', ({ job, seed }) => {
    const best = solve(job, items, setBonus, seed);
    parentPort.postMessage({ job, ids: best.worn.map((i) => i?.id ?? null) });
  });
  return;
}

function loadApp() {
  const { outputFiles } = require('esbuild').buildSync({
    stdin: {
      contents: `export { fetchItemsBatch, fetchItemSetsBatch } from './services/dofusdb';
        export { computeBuildStats, investFor } from './utils/buildStats';`,
      resolveDir: path.join(root, 'src'), loader: 'ts',
    },
    bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
  });
  const bundle = new Module('app');
  bundle._compile(outputFiles[0].text, path.join(root, 'app.cjs'));
  return bundle.exports;
}

async function pool(size, tasks, run) {
  const queue = [...tasks];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await run(queue.shift()); }));
}

async function page(type, skip) {
  const select = ['id', 'typeId', 'hasRecipe', 'dropMonsterIds', 'twoHanded', 'criterions'].map((k) => `&$select[]=${k}`).join('');
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${API}/items?typeId=${type}&$limit=50&$skip=${skip}&$sort[id]=1${select}`, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

const shortSet = (name) => name.replace(/^Panoplie\s+(de la |de l['’]|des |du |de |d['’])?/i, '');

async function main() {
  globalThis.window = { dispatchEvent() {} };
  const app = loadApp();
  const raw = [];
  const more = [];
  await pool(6, [...new Set(SLOTS.flatMap(([, t]) => t)), TROPHY, DOFUS], async (type) => {
    const first = await page(type, 0);
    raw.push(...first.data);
    for (let skip = 50; skip < first.total; skip += 50) more.push([type, skip]);
  });
  await pool(6, more, async ([type, skip]) => { raw.push(...(await page(type, skip)).data); });
  raw.sort((a, b) => a.id - b.id);

  const details = new Map();
  const chunks = [];
  for (let i = 0; i < raw.length; i += 200) chunks.push(raw.slice(i, i + 200).map((r) => r.id));
  await pool(5, chunks, async (ids) => { for (const [id, d] of await app.fetchItemsBatch(ids)) details.set(id, d); });
  if (details.size !== raw.length) throw new Error(`${raw.length - details.size} objets non lus`);
  const setIds = [...new Set([...details.values()].map((d) => d.itemSetId).filter((id) => id > 0))];
  const sets = await app.fetchItemSetsBatch(setIds);
  if (sets.size !== setIds.length) throw new Error('panoplies manquantes');

  const items = raw.map((r) => {
    const d = details.get(r.id);
    return {
      id: r.id, type: r.typeId, level: d.level, set: d.itemSetId > 0 ? d.itemSetId : 0, stats: d.numericStats, conditionText: r.criterions || '',
      twoHanded: r.twoHanded, obtainable: r.hasRecipe || (r.dropMonsterIds || []).length > 0,
    };
  }).filter((i) => Object.keys(i.stats).length);

  const results = new Map();
  const queue = JOBS.map((job, i) => ({ job, seed: i + 1 })).sort((a, b) => b.job.level - a.job.level);
  const workers = Math.max(1, Math.min(8, os.cpus().length - 2));
  await Promise.all(Array.from({ length: Math.min(workers, queue.length) }, () => new Promise((resolve, reject) => {
    const worker = new Worker(__filename, { workerData: { items, sets: [...sets.values()] } });
    const next = () => { const task = queue.shift(); if (task) worker.postMessage(task); else worker.terminate().then(resolve); };
    worker.on('message', ({ job, ids }) => { results.set(JSON.stringify(job), ids); next(); });
    worker.on('error', reject);
    next();
  })));

  const problems = [];
  const stuffs = JOBS.map((job) => {
    const ids = results.get(JSON.stringify(job));
    const ref = (id) => { const d = details.get(id); return { dofusdbId: id, name: d.name, iconUrl: d.iconUrl }; };
    const worn = SLOTS.flatMap(([slot], i) => (ids[i] ? [{ slot, ...ref(ids[i]), level: details.get(ids[i]).level }] : []));
    const dofusSlots = ids.slice(10).filter(Boolean).map(ref);
    const counts = new Map();
    for (const it of worn) { const set = details.get(it.dofusdbId).itemSetId; if (set > 0) counts.set(set, (counts.get(set) || 0) + 1); }
    const names = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ name: shortSet(sets.get(id).name), n }));
    const id = `${job.element.toLowerCase()}-${job.level}${job.dofus ? '-dofus' : ''}`;
    const stuff = {
      id,
      name: `${job.element} ${job.level} — ${names.slice(0, 2).map((s) => s.name).join(' / ') || 'objets variés'}`,
      tagline: names.map((s) => `${s.name} (${s.n} objets)`).join(', '),
      levelBracket: job.level, element: job.element, budget: job.dofus ? 'Avec Dofus' : 'Sans Dofus', items: worn, dofusSlots,
    };
    const stats = app.computeBuildStats({ level: job.level, items: worn, dofus: dofusSlots, parcho: true, investElement: app.investFor(stuff, details) }, details, sets);
    if (stats.warnings.length) problems.push(`${id} : ${stats.warnings.join(' ; ')}`);
    console.log(`${id.padEnd(18)} ${stats.pa} PA ${stats.pm} PM ${stats.po} PO  ${String(stats.vit).padStart(5)} PV  ${stats.crit} % crit  ${stuff.name}`);
    return stuff;
  });
  if (problems.length) throw new Error(`rien n'est écrit, conditions non remplies :\n${problems.join('\n')}`);
  fs.writeFileSync(target, `[\n${stuffs.map((s) => JSON.stringify(s)).join(',\n')}\n]\n`);
  console.log(`${stuffs.length} stuffs écrits, calculés sur ${items.length} objets.`);
}

main().catch((error) => { console.error(`Échec : ${error.message}`); process.exitCode = 1; });
