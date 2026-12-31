// Le HUD ne s'affiche que par-dessus Dofus : il se cache quand une autre application passe devant.
// `front` vient de l'assistant Windows : 'dofus', 'dodex', 'other', ou 'unknown' s'il ne répond pas (le HUD reste alors visible).
function createHudFocus({ windows, onHide = () => {}, onShow = () => {}, delay = 250 }) {
  let enabled = false;
  let front = 'unknown';
  let timer = null;
  const hidden = new Set();
  const live = (w) => Boolean(w && !w.isDestroyed());
  const away = () => enabled && front === 'other';

  function reveal() {
    clearTimeout(timer);
    timer = null;
    for (const w of [...hidden]) {
      hidden.delete(w);
      if (!live(w)) continue;
      // showInactive : le clavier reste à Dofus.
      if (!w.isVisible()) w.showInactive();
      w.setAlwaysOnTop(true, 'screen-saver');
      onShow(w);
    }
  }

  function conceal() {
    timer = null;
    if (!away()) return;
    for (const w of windows()) {
      if (!live(w) || !w.isVisible()) continue;
      hidden.add(w);
      w.hide();
      onHide(w);
    }
  }

  function update() {
    if (!away()) reveal();
    // Court délai : Windows passe parfois par une fenêtre intermédiaire pendant un changement.
    else if (!timer) timer = setTimeout(conceal, delay);
  }

  return {
    setEnabled(flag) { enabled = Boolean(flag); update(); return enabled; },
    setFront(value) { front = ['dofus', 'dodex', 'other'].includes(value) ? value : 'unknown'; update(); },
    isHidden: (w) => hidden.has(w),
    // La fenêtre a été montrée, cachée ou fermée exprès : elle n'est plus à réafficher toute seule.
    forget: (w) => { hidden.delete(w); },
  };
}

module.exports = { createHudFocus };
