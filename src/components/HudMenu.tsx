import React from 'react';
import { HudSizePreset } from '../types/dofus';

function Switch({ on, label, detail, onClick }: { on: boolean; label: string; detail?: string; onClick: () => void }) {
  return (
    <button type="button" className="hud-menu-row" role="switch" aria-checked={on} onClick={onClick}>
      <span>{label}{detail && <small>{detail}</small>}</span><i aria-hidden="true" />
    </button>
  );
}

/** Tout ce qui encombrait la barre du HUD, rangé au même endroit. */
export function HudMenu(p: {
  size: HudSizePreset; onSize: (s: HudSizePreset) => void;
  opacity: number; onOpacity: (v: number) => void;
  auto: boolean; onAuto: () => void;
  sound: boolean; onSound: () => void;
  timer: boolean; onTimer: () => void;
  locked: boolean; onLock: () => void;
}) {
  const sizes: [HudSizePreset, string][] = [['micro', 'Mini'], ['compact', 'Normal'], ['comfort', 'Grand']];
  return (
    <div className="hud-menu" role="group" aria-label="Réglages du HUD">
      <div className="hud-menu-seg" role="group" aria-label="Taille du HUD">
        {sizes.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={p.size === id} onClick={() => p.onSize(id)}>{label}</button>
        ))}
      </div>
      <label className="hud-menu-row">
        <span>Opacité</span>
        <input type="range" className="dodex-slider" min={0.3} max={1} step={0.05} value={p.opacity}
          onChange={(e) => p.onOpacity(Number(e.target.value))} />
        <b className="tabular-nums">{Math.round(p.opacity * 100)}%</b>
      </label>
      <Switch on={p.auto} label="Voyage automatique" detail="Envoie le /travel de l’étape suivante" onClick={p.onAuto} />
      <Switch on={p.locked} label="Clic traversant" detail="Alt+L pour reprendre la main" onClick={p.onLock} />
      {p.size !== 'micro' && <Switch on={p.timer} label="Chrono de farm" onClick={p.onTimer} />}
      <Switch on={p.sound} label="Sons" onClick={p.onSound} />
      <div className="hud-menu-seg" role="group" aria-label="Position du HUD">
        <button type="button" onClick={() => window.krosmoAPI?.snapHudEdge?.('left')}>Coller à gauche</button>
        <button type="button" onClick={() => window.krosmoAPI?.snapHudEdge?.('right')}>Coller à droite</button>
      </div>
    </div>
  );
}
