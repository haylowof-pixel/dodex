import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from './DofusGlyphs';

/** Échelle du HUD (taille de la fenêtre / taille prévue) : le texte ne descend pas sous 70 % en tout. */
export const HudScale = createContext(1);

const NAV = 24;

/**
 * Le HUD ne défile jamais. Le contenu rétrécit un peu pour tenir ; s'il est vraiment trop long,
 * il est coupé en pages, jamais au milieu d'une ligne ou d'un bouton.
 */
export function HudPages({ children, resetKey, className = '' }: {
  children: React.ReactNode; resetKey?: React.Key; className?: string;
}) {
  const hud = useContext(HudScale);
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ zoom: number; cuts: number[]; end: number }>({ zoom: 1, cuts: [0], end: 0 });
  const [page, setPage] = useState(0);
  const lastWheel = useRef(0);
  const min = Math.min(1, Math.max(0.8, 0.7 / hud));

  const measure = useCallback(() => {
    const b = box.current, el = inner.current;
    if (!b || !el || !b.clientHeight) return;
    const room = b.clientHeight;
    const height = (z: number) => { el.style.zoom = String(z); return el.offsetHeight * z; };
    let zoom = 1, cuts = [0], end = height(1);
    if (end > room + 1) {
      if (height(min) <= room) {
        let low = min, high = 1;
        for (let i = 0; i < 5; i++) { const mid = (low + high) / 2; if (height(mid) <= room) low = mid; else high = mid; }
        zoom = low; end = height(low);
      } else {
        zoom = Math.max(min, 0.92); end = height(zoom);
        cuts = pageCuts(el, b.getBoundingClientRect().width / b.offsetWidth, end, room - NAV);
      }
    }
    el.style.zoom = String(zoom);
    setFit((f) => f.zoom === zoom && Math.abs(f.end - end) < 1 && f.cuts.length === cuts.length && f.cuts.every((c, i) => Math.abs(c - cuts[i]) < 1) ? f : { zoom, cuts, end });
  }, [min]);

  // Seulement quand le contenu change : une mesure prise pendant une animation relancerait la suivante sans fin.
  useLayoutEffect(measure, [measure, children]);
  useEffect(() => {
    const el = inner.current!;
    let frame = 0;
    const later = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const size = new ResizeObserver(later);
    size.observe(box.current!); size.observe(el);
    const tree = new MutationObserver(later);
    tree.observe(el, { childList: true, subtree: true, characterData: true });
    el.addEventListener('animationend', later);
    return () => { cancelAnimationFrame(frame); size.disconnect(); tree.disconnect(); el.removeEventListener('animationend', later); };
  }, [measure]);
  useLayoutEffect(() => setPage(0), [resetKey]);

  const count = fit.cuts.length;
  const current = Math.min(page, count - 1);
  const start = fit.cuts[current];
  const stop = fit.cuts[current + 1] ?? fit.end;
  const go = (n: number) => setPage(Math.max(0, Math.min(count - 1, n)));

  return (
    <div ref={box} className={`hud-pages ${className}`}
      onWheel={(e) => {
        if (count < 2 || Math.abs(e.deltaY) < 4 || e.timeStamp - lastWheel.current < 170) return;
        lastWheel.current = e.timeStamp;
        go(current + (e.deltaY > 0 ? 1 : -1));
      }}
      onFocus={(e) => {
        // Tabulation vers un élément d'une autre page : on tourne la page au lieu de laisser défiler.
        const b = box.current!;
        b.querySelectorAll('.hud-pages-view').forEach((v) => { v.scrollTop = 0; });
        if (count < 2 || !inner.current!.contains(e.target)) return;
        const k = b.getBoundingClientRect().width / b.offsetWidth;
        const y = (e.target.getBoundingClientRect().top - inner.current!.getBoundingClientRect().top) / k + 2;
        let n = 0;
        fit.cuts.forEach((c, i) => { if (c <= y) n = i; });
        if (n !== current) go(n);
      }}>
      <div className="hud-pages-view" style={count > 1 ? { height: stop - start } : undefined}>
        <div className="hud-pages-move" style={{ transform: start ? `translateY(${-start}px)` : undefined }}>
          <div ref={inner} className="hud-pages-inner">{children}</div>
        </div>
      </div>
      {count > 1 && (
        <nav className="hud-pages-nav" aria-label="Pages">
          <button type="button" aria-label="Page précédente" disabled={!current} onClick={() => go(current - 1)}><ChevronLeft size={12} /></button>
          <span className="tabular-nums" aria-live="polite">{current + 1} / {count}</span>
          <button type="button" aria-label="Page suivante" disabled={current === count - 1} onClick={() => go(current + 1)}><ChevronRight size={12} /></button>
        </nav>
      )}
    </div>
  );
}

/** Débuts de page : on remonte la coupe tant qu'elle traverse une ligne de texte, un bouton ou une image. */
function pageCuts(el: HTMLElement, ratio: number, end: number, room: number): number[] {
  if (room < 20) return [0];
  const top = el.getBoundingClientRect().top;
  const blocks: [number, number][] = [];
  const add = (r: DOMRect, from = r.top) => {
    const a = (from - top) / ratio, z = (r.bottom - top) / ratio;
    if (z - a > 1 && z - a <= room) blocks.push([a, z]);
  };
  el.querySelectorAll('button,img,input,select,label,[data-bloc]').forEach((n) => {
    // data-bloc="titre" : le bloc reste sur la même page que le titre juste au-dessus.
    const title = n.getAttribute('data-bloc') === 'titre' && n.previousElementSibling;
    add(n.getBoundingClientRect(), title ? title.getBoundingClientRect().top : undefined);
  });
  const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (texts.nextNode()) {
    if (!texts.currentNode.textContent!.trim()) continue;
    range.selectNodeContents(texts.currentNode);
    for (const r of Array.from(range.getClientRects())) add(r);
  }
  const cuts = [0];
  while (end - cuts[cuts.length - 1] > room + 1 && cuts.length < 200) {
    const from = cuts[cuts.length - 1];
    let cut = from + room;
    for (let again = true; again;) {
      again = false;
      for (const [a, z] of blocks) if (a > from + 1 && a < cut - 0.5 && z > cut + 0.5) { cut = a - 1; again = true; }
    }
    cuts.push(cut > from + 12 ? cut : from + room);
  }
  return cuts;
}
