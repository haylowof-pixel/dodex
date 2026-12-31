const test = require('node:test');
const assert = require('node:assert/strict');
const { createHudFocus } = require('../electron/hud-focus.cjs');

const fakeWindow = () => ({
  visible: true, destroyed: false, focused: 0,
  isDestroyed() { return this.destroyed; }, isVisible() { return this.visible; },
  hide() { this.visible = false; }, showInactive() { this.visible = true; }, show() { this.visible = true; this.focused++; },
  setAlwaysOnTop() {},
});
const setup = () => {
  const hud = fakeWindow();
  const events = [];
  const focus = createHudFocus({ windows: () => [hud, null], delay: 20, onHide: () => events.push('hide'), onShow: () => events.push('show') });
  return { hud, focus, events, wait: () => new Promise((r) => setTimeout(r, 60)) };
};

test('le HUD se cache hors de Dofus et revient sans prendre le clavier', async () => {
  const { hud, focus, events, wait } = setup();
  focus.setEnabled(true);
  focus.setFront('dofus'); await wait(); assert.equal(hud.visible, true);
  focus.setFront('other'); await wait(); assert.equal(hud.visible, false);
  focus.setFront('dofus'); assert.equal(hud.visible, true);
  assert.equal(hud.focused, 0);
  assert.deepEqual(events, ['hide', 'show']);
});
test('cliquer sur DODEX ou le HUD ne le cache pas, un passage éclair non plus', async () => {
  const { hud, focus, wait } = setup();
  focus.setEnabled(true);
  focus.setFront('dodex'); await wait(); assert.equal(hud.visible, true);
  focus.setFront('other'); focus.setFront('dofus'); await wait(); assert.equal(hud.visible, true);
});
test('réglage coupé ou assistant Windows arrêté : le HUD reste visible', async () => {
  const { hud, focus, wait } = setup();
  focus.setFront('other'); await wait(); assert.equal(hud.visible, true);
  focus.setEnabled(true); await wait(); assert.equal(hud.visible, false);
  focus.setEnabled(false); assert.equal(hud.visible, true);
  focus.setEnabled(true); await wait(); assert.equal(hud.visible, false);
  focus.setFront('n’importe quoi'); assert.equal(hud.visible, true);
});
test('un HUD caché ou fermé exprès ne revient pas tout seul', async () => {
  const { hud, focus, wait } = setup();
  focus.setEnabled(true);
  focus.setFront('other'); await wait(); focus.forget(hud);
  focus.setFront('dofus'); assert.equal(hud.visible, false);
  hud.visible = true; focus.setFront('other'); await wait();
  hud.destroyed = true; focus.setFront('dofus'); assert.equal(hud.visible, false);
});
