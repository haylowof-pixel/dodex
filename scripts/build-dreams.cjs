// Écrit src/data/dreams.json : les boss (PV, résistances) et les modificateurs de salle des Songes, lus sur DofusDB.
//
// Les modificateurs sont des sorts du jeu nommés « Rêve / Paradoxe / Cauchemar de <boss> ». Seule une partie a un
// texte officiel (`text`) ; pour les autres on garde les effets lus dans les données (`effects`), sans dire qui est
// visé ni quand ils se déclenchent, car DofusDB ne le donne pas en clair.
//
// À relancer après une mise à jour du jeu : node scripts/build-dreams.cjs
const fs = require('node:fs');
const path = require('node:path');

const API = 'https://api.dofusdb.fr';
const target = path.join(__dirname, '../src/data/dreams.json');
const NAME = /^(Rêve|Paradoxe|Cauchemar) (?:de |du |des |d['’])/;
// Effets qui lancent un autre sort : on lit les effets de ce sort.
const CASTS = new Set([792, 793, 1017, 1018, 1019, 1160, 1175, 2017, 2018, 2160, 2792, 2793, 2794, 2795]);

async function get(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${API}/${url}`, { signal: AbortSignal.timeout(25000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}

async function pool(tasks, run) {
  const queue = [...tasks];
  await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await run(queue.shift()); }));
}

async function all(query) {
  const first = await get(`${query}&$limit=50&$skip=0`);
  const rows = [...first.data];
  const skips = [];
  for (let s = 50; s < first.total; s += 50) skips.push(s);
  await pool(skips, async (s) => { rows.push(...(await get(`${query}&$limit=50&$skip=${s}`)).data); });
  if (rows.length !== first.total) throw new Error(`${query} : ${rows.length} sur ${first.total}`);
  return rows;
}

const plain = (text) => (text || '').replace(/<[^>]+>/g, '').replace(/\{\{[^}]*::([^}]*)\}\}/g, '$1').replace(/\s+/g, ' ').trim();

async function main() {
  const [monsters, spells, effects] = await Promise.all([
    all('monsters?isBoss=true&$sort[id]=1'),
    all('spells?$sort[id]=1&$select[]=id&$select[]=name&$select[]=description'),
    all('effects?$sort[id]=1'),
  ]);

  const bosses = new Map();
  for (const m of monsters) {
    const grade = m.grades.filter((g) => g.level <= 220).at(-1);
    if (!grade || !m.subareas?.length || m.hideInBestiary) continue;
    const boss = {
      id: m.id, name: m.name.fr, level: grade.level, hp: grade.lifePoints, img: m.img,
      res: { Terre: grade.reductionEarth, Feu: grade.reductionFire, Eau: grade.reductionWater, Air: grade.reductionAir, Neutre: grade.reductionNeutral },
    };
    // Même boss en deux versions : on garde celle de plus haut niveau.
    if (!bosses.has(boss.name) || bosses.get(boss.name).level < boss.level) bosses.set(boss.name, boss);
  }

  const names = new Set(spells.map((s) => s.id));
  const template = new Map(effects.map((e) => [e.id, plain(e.description?.fr?.replace(/\{\{~1~2 (.*?)\}\}/g, '§$1§'))]));
  const levels = new Map();
  const readLevels = async (ids) => {
    const missing = [...new Set(ids)].filter((id) => !levels.has(id));
    const chunks = [];
    for (let i = 0; i < missing.length; i += 25) chunks.push(missing.slice(i, i + 25));
    for (const id of missing) levels.set(id, null);
    await pool(chunks, async (chunk) => {
      for (const l of await all(`spell-levels?${chunk.map((id) => `spellId[$in][]=${id}`).join('&')}&$sort[id]=1`)) {
        if (!levels.get(l.spellId) || levels.get(l.spellId).grade < l.grade) levels.set(l.spellId, l);
      }
    });
  };
  const children = (id) => (levels.get(id)?.effects ?? []).filter((e) => CASTS.has(e.effectId) && names.has(e.diceNum)).map((e) => e.diceNum);
  const mods = spells.filter((s) => NAME.test(s.name.fr || ''));
  let wave = mods.map((s) => s.id);
  for (let depth = 0; depth < 3; depth++) { await readLevels(wave); wave = wave.flatMap(children); }

  const describe = (id, seen, out) => {
    if (seen.has(id)) return;
    seen.add(id);
    for (const e of levels.get(id)?.effects ?? []) {
      if (CASTS.has(e.effectId)) { if (names.has(e.diceNum)) describe(e.diceNum, seen, out); continue; }
      const text = template.get(e.effectId);
      if (!text || /^Pas d'effet/.test(text) || /#[3-9]/.test(text) || !/[a-zà-ÿ]/i.test(text.replace(/#\d|§[^§]*§/g, ''))) continue;
      const range = e.diceSide > e.diceNum;
      const amount = e.diceNum || e.value;
      // « Invoque : #1 » donne un numéro de monstre, pas une quantité.
      if (/^Invoque : #1/.test(text)) { out.add('Invoque un monstre'); continue; }
      const line = text.replace(/§([^§]*)§/g, range ? '$1' : '').replace(/(\{\{~[pz]s\}\})+/g, amount > 1 ? 's' : '')
        .replace('#1', amount).replace('#2', range ? e.diceSide : '').replace(/\s+/g, ' ').replace(/^(?=\d)/, '+').trim();
      if (/[{}#]/.test(line)) continue;
      out.add(line + (e.duration > 0 ? ` (${e.duration} tour${e.duration > 1 ? 's' : ''})` : ''));
    }
  };
  const byName = new Map();
  for (const s of mods) byName.set(s.name.fr, [...(byName.get(s.name.fr) ?? []), s]);
  const modifiers = [...byName].map(([name, list]) => {
    const text = [...new Set(list.map((s) => plain(s.description?.fr)).filter((t) => t && !/^Sort déclenché/.test(t)))].join(' ');
    const found = new Set();
    if (!text) { const seen = new Set(); for (const s of list) describe(s.id, seen, found); }
    return { name, tier: name.match(NAME)[1], ...(text ? { text } : {}), ...(found.size ? { effects: [...found].slice(0, 5) } : {}) };
  });

  const collator = new Intl.Collator('fr');
  const out = {
    bosses: [...bosses.values()].sort((a, b) => collator.compare(a.name, b.name)),
    modifiers: modifiers.sort((a, b) => collator.compare(a.name, b.name)),
  };
  const lines = (list) => list.map((x) => `    ${JSON.stringify(x)}`).join(',\n');
  fs.writeFileSync(target, `{\n  "bosses": [\n${lines(out.bosses)}\n  ],\n  "modifiers": [\n${lines(out.modifiers)}\n  ]\n}\n`);
  console.log(`${out.bosses.length} boss, ${modifiers.length} modificateurs (${modifiers.filter((m) => m.text).length} avec texte officiel, ${modifiers.filter((m) => m.effects).length} avec effets lus).`);
}

main().catch((error) => { console.error(`Échec, rien n'est écrit : ${error.message}`); process.exitCode = 1; });
