const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const mod = { exports: {} };
new Function('module', 'exports', 'require', ts.transpileModule(fs.readFileSync(path.resolve(__dirname, '../src/data/themes.ts'), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText)(mod, mod.exports, require);
const { THEME_PRESETS, buildTheme, currentTheme, darkBase, DEFAULT_SETTINGS, readThemeCode, readThemeSettings, themeCode } = mod.exports;
const after = (stored) => {
  const s = readThemeSettings(stored);
  return { ...s, theme: currentTheme({ ...DEFAULT_SETTINGS, ...stored, ...s }) };
};
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

test('première installation : Noir Dofus', () => {
  assert.equal(after({}).theme.id, 'noir-dofus');
  assert.equal(DEFAULT_SETTINGS.accentColor, THEME_PRESETS[0].accent);
});

test('le thème d’office de l’ancienne version laisse la place au nouveau, mais un choix récent reste', () => {
  const old = { themePreset: 'pandala-jade', accentColor: '#ECC46A', secondaryColor: '#D48244' };
  assert.equal(after(old).theme.id, 'noir-dofus');
  assert.equal(after({ ...old, themeVersion: 1 }).theme.id, 'pandala-jade');
});

test('un thème retiré garde son nom et ses couleurs', () => {
  const { theme, customThemes } = after({ themePreset: 'cyber-tokyo', accentColor: '#FF2E8E', secondaryColor: '#00F2FF' });
  assert.deepEqual([theme.name, theme.accent, theme.secondary, theme.bgBase], ['Cyber Tokyo', '#FF2E8E', '#00F2FF', '#120624']);
  assert.equal(customThemes.length, 1);
  assert.equal(after({ themePreset: 'ecaflipus-neon' }).theme.name, 'Cyber Tokyo');
});

test('des couleurs réglées à la main deviennent « Mon thème »', () => {
  const { theme } = after({ themePreset: 'frigost-glacier', accentColor: '#ff0000', secondaryColor: '#818CF8' });
  assert.deepEqual([theme.name, theme.accent, theme.secondary], ['Mon thème', '#ff0000', '#818CF8']);
});

test('relire deux fois ne change rien', () => {
  const once = readThemeSettings({ themePreset: 'cyber-tokyo', accentColor: '#FF2E8E', secondaryColor: '#00F2FF' });
  assert.deepEqual(readThemeSettings(once), once);
});

test('réglages abîmés : retour au thème de base', () => {
  assert.equal(after({ themePreset: 'inconnu', customThemes: 'x' }).theme.id, 'noir-dofus');
  assert.equal(after({ themeVersion: 1, themePreset: 'perso-a', customThemes: [{ id: 'perso-a', name: 'A', accent: 'red' }] }).theme.id, 'noir-dofus');
  const odd = after({ themePreset: 'cyber-tokyo', accentColor: 'url(x)', secondaryColor: '#00F2FF' }).theme;
  assert.equal(odd.accent, '#FF2E8E');
});

test('le fond reste assez sombre pour lire les textes, quelle que soit la couleur', () => {
  for (const base of ['#ffffff', '#ff0000', '#ffff00', '#00ffff', '#808080', '#000000', '#3030ff']) {
    const t = buildTheme({ id: 'perso-x', name: 'x', accent: '#ffffff', secondary: '#ffffff', base, frames: true });
    assert.ok(contrast('#f6f4ee', t.bgElevated) > 4.5, `${base} → ${t.bgElevated}`);
  }
  assert.equal(darkBase('#000000'), '#000000');
});

test('un code de thème se relit, un code abîmé est refusé', () => {
  const theme = { name: 'Lagon', accent: '#22D3EE', secondary: '#F0ABFC', base: '#06121A', frames: true };
  assert.deepEqual(readThemeCode(` ${themeCode(theme)}\n`), theme);
  for (const bad of ['', 'DODEX|x|22D3EE|F0ABFC|06121A', 'DODEX|x|22D3EE|F0ABFC|zzzzzz|1', 'DODEX||22D3EE|F0ABFC|06121A|1']) assert.equal(readThemeCode(bad), null);
});
