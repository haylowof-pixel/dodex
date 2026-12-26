import React, { useEffect, useMemo, useState } from 'react';
import { DREAM_MODIFIERS, type DreamModifier } from '../data/dreamsData';

type Archetype = 'distance' | 'melee' | 'tank';

/** Bonus ou malus d'un modificateur selon ton style de jeu (jugement de jeu, à ajuster avec l'expérience). */
const SYNERGY: Record<string, Partial<Record<Archetype, number>>> = {
  'r-iop': { melee: 2, tank: 1, distance: -1 },
  'r-cra': { distance: 2, melee: -1 },
  'r-eni': { distance: 1, melee: 1, tank: 1 },
  'p-pandawa': { tank: 1, distance: -1 },
  'p-sram': { distance: 1 },
  'p-roublard': { melee: -1 },
  'p-ouginak': { melee: 1 },
};

const DANGER_SCORE: Record<DreamModifier['danger'], number> = { 'Sûr': 2, Prudence: 0, Mortel: -3 };

function verdict(m: DreamModifier, style: Archetype, floor: number) {
  let score = DANGER_SCORE[m.danger] + (SYNERGY[m.id]?.[style] ?? 0);
  if (m.tier === 'Cauchemar' && floor >= 300) score -= 1;
  if (score >= 2) return { score, label: 'Prends-la', color: '#34d399' };
  if (score >= 0) return { score, label: 'Correct', color: '#fbbf24' };
  return { score, label: 'Évite-la', color: '#fb7185' };
}

interface Run { at: number; floor: number; reflets: number; end: 'fin' | 'mort' | 'abandon' }

const END_LABEL: Record<Run['end'], string> = { fin: 'Terminée', mort: 'Mort', abandon: 'Abandon' };

/** Aide pendant une run : compare les salles proposées, puis garde l'historique des runs. */
export const DreamsRunPanel: React.FC<{ profileId: string; floor: number; reflets: number; style: Archetype }> = ({ profileId, floor, reflets, style }) => {
  const historyKey = `dodex_dreams_history_${profileId}`;
  const [offered, setOffered] = useState<string[]>([]);
  const [runs, setRuns] = useState<Run[]>(() => {
    try { return JSON.parse(localStorage.getItem(historyKey) || '[]'); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem(historyKey, JSON.stringify(runs.slice(0, 30))); }, [historyKey, runs]);

  const ranked = useMemo(
    () => offered.map((id) => DREAM_MODIFIERS.find((m) => m.id === id)).filter((m): m is DreamModifier => Boolean(m))
      .map((m) => ({ m, v: verdict(m, style, floor) })).sort((a, b) => b.v.score - a.v.score),
    [offered, style, floor],
  );
  const toggle = (id: string) => setOffered((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 3 ? prev : [...prev, id]));
  const record = (end: Run['end']) => setRuns((prev) => [{ at: Date.now(), floor, reflets, end }, ...prev]);

  const best = runs.reduce((n, r) => Math.max(n, r.floor), 0);
  const avg = runs.length ? Math.round(runs.reduce((n, r) => n + r.floor, 0) / runs.length) : 0;
  const totalReflets = runs.reduce((n, r) => n + r.reflets, 0);

  return (
    <div className="dodex-surface-quiet dreams-run" style={{ padding: 15, display: 'grid', gap: 12 }}>
      <div>
        <div className="font-dofus" style={{ fontSize: 15, fontWeight: 800, color: '#fff' }}>Quelle salle prendre ?</div>
        <div style={{ fontSize: 11.5, color: 'var(--kg-text-muted)', marginTop: 2 }}>
          Coche les 2 ou 3 modificateurs proposés en jeu : DODEX classe la meilleure salle pour ton style ({style === 'distance' ? 'distance' : style === 'melee' ? 'mêlée' : 'tank'}) à l'étage {floor}.
        </div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
        {DREAM_MODIFIERS.map((m) => (
          <button key={m.id} type="button" className="dofus-btn" aria-pressed={offered.includes(m.id)} onClick={() => toggle(m.id)}
            style={{ padding: '3px 9px', fontSize: 11, borderColor: offered.includes(m.id) ? 'var(--kg-accent)' : undefined }}>
            {m.name.replace(/^(Rêve|Paradoxe|Cauchemar) (de |d'|du )?/, '')}
            <small style={{ opacity: .6, marginLeft: 4 }}>{m.tier === 'Rêve' ? 'R' : m.tier === 'Paradoxe' ? 'P' : 'C'}</small>
          </button>
        ))}
      </div>
      {ranked.length > 0 && (
        <div style={{ display: 'grid', gap: 6 }}>
          {ranked.map(({ m, v }, i) => (
            <div key={m.id} style={{ display: 'grid', gap: 2, padding: '8px 11px', borderRadius: 10, border: `1px solid ${v.color}55`, background: `${v.color}10` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <b style={{ color: '#fff', fontSize: 12.5 }}>{i === 0 && ranked.length > 1 ? '★ ' : ''}{m.name}</b>
                <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 800, color: v.color }}>{v.label}</span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--kg-text-muted)' }}>{m.counter}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ borderTop: '1px solid rgba(255,255,255,.07)', paddingTop: 11, display: 'grid', gap: 9 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="font-dofus" style={{ fontSize: 14, fontWeight: 800, color: '#fff' }}>Historique des runs</span>
          <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--kg-text-muted)' }}>Enregistre l'étage {floor} et {reflets.toLocaleString('fr-FR')} reflets :</span>
          {(['fin', 'mort', 'abandon'] as const).map((e) => (
            <button key={e} type="button" className="dofus-btn" style={{ padding: '3px 10px', fontSize: 11 }} onClick={() => record(e)}>{END_LABEL[e]}</button>
          ))}
        </div>
        {runs.length > 0 ? (
          <>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, color: '#e5e7f2' }}>
              <span>Meilleur étage <b style={{ color: 'var(--kg-accent)' }}>{best}</b></span>
              <span>Moyenne <b style={{ color: 'var(--kg-accent)' }}>{avg}</b></span>
              <span>Reflets cumulés <b style={{ color: 'var(--kg-accent)' }}>{totalReflets.toLocaleString('fr-FR')}</b></span>
              <span>{runs.length} run{runs.length > 1 ? 's' : ''}</span>
            </div>
            <div style={{ display: 'grid', gap: 3 }}>
              {runs.slice(0, 6).map((r) => (
                <div key={r.at} style={{ display: 'flex', gap: 10, fontSize: 11.5, color: 'var(--kg-text-muted)' }}>
                  <span>{new Date(r.at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</span>
                  <span style={{ color: '#fff' }}>Étage {r.floor}</span>
                  <span>{r.reflets.toLocaleString('fr-FR')} reflets</span>
                  <span style={{ marginLeft: 'auto', color: r.end === 'fin' ? '#34d399' : r.end === 'mort' ? '#fb7185' : '#fbbf24' }}>{END_LABEL[r.end]}</span>
                </div>
              ))}
            </div>
            <button type="button" className="dofus-btn" style={{ justifySelf: 'start', padding: '3px 10px', fontSize: 11 }} onClick={() => setRuns([])}>Effacer l'historique</button>
          </>
        ) : (
          <div style={{ fontSize: 11.5, color: 'var(--kg-text-dim)' }}>Aucune run enregistrée. Termine une run pour suivre ta progression.</div>
        )}
      </div>
    </div>
  );
};
