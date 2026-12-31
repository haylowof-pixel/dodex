import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { positionTooltip } from './DofusTooltip';

const DELAY = 380;

/**
 * Remplace partout la petite infobulle grise de Windows (attribut `title`) par la bulle de DODEX.
 * Le `title` est retiré le temps du survol, puis remis : l'élément garde son nom pour les lecteurs d'écran.
 */
export function TitleTooltips() {
  const [tip, setTip] = useState<{ el: Element; text: string } | null>(null);
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const bubble = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let held: { el: Element; text: string; named: boolean } | null = null;
    let timer = 0;
    const release = () => {
      window.clearTimeout(timer);
      if (held) {
        if (!held.el.hasAttribute('title')) held.el.setAttribute('title', held.text);
        if (held.named) held.el.removeAttribute('aria-label');
        held = null;
      }
      setTip(null);
      setAt(null);
    };
    const over = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const el = target?.closest('[title]');
      if (held && target && held.el.contains(target) && (!el || el === held.el || !held.el.contains(el))) {
        // Texte changé pendant le survol (bouton marche/arrêt) : suivre le nouveau.
        const fresh = held.el.getAttribute('title');
        if (!fresh) return;
      }
      release();
      const text = el?.getAttribute('title')?.trim();
      if (!el || !text) return;
      const named = !el.hasAttribute('aria-label') && !el.textContent?.trim();
      if (named) el.setAttribute('aria-label', text);
      el.removeAttribute('title');
      held = { el, text, named };
      timer = window.setTimeout(() => { if (el.isConnected) setTip({ el, text }); }, DELAY);
    };
    const leave = (event: PointerEvent) => { if (event.relatedTarget === null) release(); };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') release(); };
    document.addEventListener('pointerover', over, true);
    document.addEventListener('pointerout', leave, true);
    document.addEventListener('pointerdown', release, true);
    document.addEventListener('scroll', release, true);
    window.addEventListener('blur', release);
    window.addEventListener('keydown', key);
    return () => {
      release();
      document.removeEventListener('pointerover', over, true);
      document.removeEventListener('pointerout', leave, true);
      document.removeEventListener('pointerdown', release, true);
      document.removeEventListener('scroll', release, true);
      window.removeEventListener('blur', release);
      window.removeEventListener('keydown', key);
    };
  }, []);

  useLayoutEffect(() => {
    if (!tip || !bubble.current) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    setAt(positionTooltip(tip.el.getBoundingClientRect(), bubble.current.getBoundingClientRect(), viewport, 'bottom'));
  }, [tip]);

  if (!tip) return null;
  return createPortal(
    <div
      ref={bubble}
      role="tooltip"
      className="dofus-tooltip-bubble"
      style={{
        position: 'fixed', top: at?.top ?? 0, left: at?.left ?? 0, visibility: at ? 'visible' : 'hidden',
        maxWidth: 'min(280px, calc(100vw - 24px))', width: 'max-content', whiteSpace: 'pre-line',
        overflowWrap: 'anywhere', zIndex: 10001, pointerEvents: 'none',
      }}
    >
      {tip.text}
    </div>,
    document.body
  );
}
