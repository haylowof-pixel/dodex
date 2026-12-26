// Écrit src/data/questPlaces.json : nom et lieux réels (DofusDB) de chaque quête citée dans les guides.
// La carte s'en sert à la place des coordonnées écrites à la main. À relancer quand les guides changent.
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
const target = path.join(root, 'src/data/questPlaces.json');

function load() {
  const { outputFiles } = esbuild.buildSync({
    stdin: {
      contents: `export { DOFUS_ROADMAPS } from './data/roadmaps';
        export { PROGRESSION_GUIDES } from './data/progressionGuides';
        export { fetchQuestById } from './services/dofusdb';`,
      resolveDir: path.join(root, 'src'), loader: 'ts',
    },
    bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
  });
  const bundle = new Module('quests');
  bundle.paths = Module._nodeModulePaths(root);
  bundle._compile(outputFiles[0].text, path.join(root, 'quests.cjs'));
  return bundle.exports;
}

async function main() {
  globalThis.window = { dispatchEvent() {} };
  const { DOFUS_ROADMAPS, PROGRESSION_GUIDES, fetchQuestById } = load();
  const ids = [...new Set([...DOFUS_ROADMAPS, ...PROGRESSION_GUIDES]
    .flatMap((g) => g.phases.flatMap((p) => p.quests.map((q) => q.dofusdbId))))].sort((a, b) => a - b);
  const out = {};
  const failed = [];
  for (const id of ids) {
    try {
      const quest = await fetchQuestById(id);
      out[id] = {
        name: quest.name,
        places: quest.steps.flatMap((s) => s.objectives
          .filter((o) => o.posX !== undefined && o.posY !== undefined)
          .map((o) => ({ x: o.posX, y: o.posY, name: o.text, detail: o.npcName || o.subAreaName || s.name }))),
      };
    } catch (error) {
      failed.push(`${id} : ${error.message}`);
    }
  }
  if (failed.length) {
    console.error(`Rien n'est écrit, ${failed.length} quêtes sans réponse :\n${failed.join('\n')}`);
    process.exit(1);
  }
  fs.writeFileSync(target, JSON.stringify(out) + '\n');
  const empty = ids.filter((id) => !out[id].places.length);
  console.log(`${ids.length} quêtes écrites, ${empty.length} sans lieu connu : ${empty.join(', ')}`);
}

main();
