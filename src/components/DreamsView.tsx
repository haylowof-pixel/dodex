import { SectionNav, ChoicePanel } from './EclipseNav';
import React, { useEffect, useMemo, useState } from 'react';
import { Search, Shield } from 'lucide-react';
import { Sparkles, Swords } from './DofusGlyphs';
import { CharacterProfile } from '../types/dofus';
import { DOFUS_UI_ICONS } from '../data/uiIcons';
import {
  DREAM_BONUS_PRIORITIES,
  DREAM_BOSSES,
  DreamElement,
  isLocked,
  DREAM_MODIFIERS,
  DreamModifier,
} from '../data/dreamsData';
import { CoordChip } from './CoordChip';
import { DreamsRunPanel } from './DreamsRunPanel';

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ELEMENTS: DreamElement[] = ['Terre', 'Feu', 'Eau', 'Air', 'Neutre'];

interface DreamsViewProps {
  profile: CharacterProfile;
  onTravel: (x: number, y: number, label?: string) => void;
}

export const DreamsView: React.FC<DreamsViewProps> = ({ profile, onTravel }) => {
  const stateKey = `dodex_dreams_run_${profile.id}`;
  const [floor, setFloor] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(stateKey) || '{}');
      return Number(saved.floor) || 200;
    } catch {
      return 200;
    }
  });
  const [reflets, setReflets] = useState<number>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(stateKey) || '{}');
      return Number(saved.reflets) || 0;
    } catch {
      return 0;
    }
  });
  const [modSearch, setModSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'Tous' | DreamModifier['tier']>('Tous');
  const [bossSearch, setBossSearch] = useState('');
  const [archetype, setArchetype] = useState<'distance' | 'melee' | 'tank'>('distance');

  useEffect(() => {
    localStorage.setItem(stateKey, JSON.stringify({ floor, reflets }));
  }, [stateKey, floor, reflets]);

  const filteredModifiers = useMemo(() => {
    const words = fold(modSearch).split(/\s+/).filter(Boolean);
    return DREAM_MODIFIERS.filter((m) => {
      if (tierFilter !== 'Tous' && m.tier !== tierFilter) return false;
      const text = fold([m.name, m.text, ...(m.effects ?? [])].join(' '));
      return words.every((w) => text.includes(w));
    });
  }, [modSearch, tierFilter]);

  const filteredBosses = useMemo(() => {
    const words = fold(bossSearch).split(/\s+/).filter(Boolean);
    return DREAM_BOSSES.filter((b) => words.every((w) => fold(b.name).includes(w))).sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));
  }, [bossSearch]);

  return (
    <div className="anim-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 24 }}>
      {/* Editorial Header */}
      <div
        className="dodex-page-header"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          padding: '2px 2px 14px',
        }}
      >
        <div>
          <h2
            className="font-dofus"
            style={{
              fontSize: 21,
              fontWeight: 800,
              color: '#faf9fd',
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              letterSpacing: '-0.025em',
            }}
          >
            <img src={DOFUS_UI_ICONS.songesInfinis} alt="" style={{ width: 24, height: 24, objectFit: 'contain' }} />
            Assistant Songes Infinis (PvM 200)
          </h2>
          <p style={{ fontSize: 12, color: 'var(--kg-text-muted)', marginTop: 2 }}>
            Compare les salles proposées, note tes combats, et retrouve les vrais boss et modificateurs du jeu.
          </p>
        </div>

        <CoordChip x={-2} y={-2} label="Accès Songes (Zaap)" onTravel={onTravel} />
      </div>

      {/* Live Run Tracker Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: 10 }}>
        <div className="dodex-surface-quiet" style={{ padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--kg-text-dim)', textTransform: 'uppercase' }}>
              Étage actuel ({profile.name})
            </div>
            <input
              type="number"
              min={1}
              aria-label="Étage actuel"
              className="dofus-input tabular-nums"
              style={{ width: 90, padding: '4px 8px', fontSize: 15, fontWeight: 800, marginTop: 4 }}
              value={floor}
              onChange={(e) => setFloor(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
            />
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="button" className="dofus-btn" style={{ padding: '4px 9px' }} onClick={() => setFloor((f) => Math.max(1, f - 1))}>
              -1
            </button>
            <button type="button" className="dofus-btn dofus-btn-primary" style={{ padding: '4px 9px' }} onClick={() => setFloor((f) => f + 1)}>
              +1
            </button>
          </div>
        </div>

        <div className="dodex-surface-quiet" style={{ padding: '12px 14px' }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--kg-text-dim)', textTransform: 'uppercase' }}>
            Reflets Oniriques en poche
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <img src={DOFUS_UI_ICONS.refletOnirique} alt="" style={{ width: 22, height: 22, objectFit: 'contain' }} />
            <input
              type="number"
              min={0}
              step={50}
              className="dofus-input tabular-nums"
              style={{ width: 120, padding: '4px 8px', fontSize: 13, fontWeight: 700 }}
              value={reflets}
              onChange={(e) => setReflets(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
        </div>

      </div>

      <DreamsRunPanel key={profile.id} profileId={profile.id} floor={floor} setFloor={setFloor} reflets={reflets} setReflets={setReflets} />

      {/* Modifiers Encyclopedia */}
      <div className="dodex-surface-quiet" style={{ padding: 15, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={15} style={{ color: 'var(--kg-accent)' }} />
            <span className="font-dofus" style={{ fontSize: 15, fontWeight: 800, color: '#fff' }}>
              Modificateurs de Salles ({filteredModifiers.length})
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <ChoicePanel label="Palier" value={tierFilter} onSelect={setTierFilter}
              options={(['Tous','Rêve','Paradoxe','Cauchemar'] as const).map(id => ({id,label:id}))}/>
            <div style={{ position: 'relative', width: 200 }}>
              <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--kg-text-dim)' }} />
              <input
                type="text"
                className="dofus-input"
                style={{ paddingLeft: 28, fontSize: 11.5 }}
                placeholder="Chercher un modificateur…"
                value={modSearch}
                onChange={(e) => setModSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(295px, 1fr))', gap: 9, maxHeight: 420, overflowY: 'auto' }}>
          {filteredModifiers.map((m) => (
            <div
              key={m.name}
              style={{
                padding: '10px 12px',
                borderRadius: 11,
                background: 'rgba(255,255,255,0.025)',
                border: '1px solid rgba(255,255,255,0.065)',
                fontSize: 11,
                lineHeight: 1.4,
                color: '#d7d5e2',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800, color: '#fff', marginBottom: 4 }}>{m.name}</div>
              {m.text ?? (m.effects
                ? <>{m.effects.join(' · ')} <em style={{ color: 'var(--kg-text-dim)' }}>(cible et déclencheur inconnus)</em></>
                : <em style={{ color: 'var(--kg-text-dim)' }}>Effet non décrit dans les données du jeu.</em>)}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom 2-column: Boss Tier List + Bonus Purchase Priorities */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 14 }}>
        {/* Boss Tier List */}
        <div className="dodex-surface-quiet" style={{ padding: 15, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <span className="font-dofus" style={{ fontSize: 14.5, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Swords size={15} style={{ color: 'var(--kg-accent)' }} />
              Boss : PV et résistances de base ({filteredBosses.length})
            </span>
            <input type="search" className="dofus-input" style={{ width: 170, fontSize: 11.5 }} aria-label="Chercher un boss" placeholder="Chercher un boss…"
              value={bossSearch} onChange={(e) => setBossSearch(e.target.value)} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 330, overflowY: 'auto' }}>
            {filteredBosses.map((b) => {
              const weakest = Math.min(...ELEMENTS.map((e) => b.res[e]));
              return (
                <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 10px', borderRadius: 9, background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <img src={b.img} alt="" loading="lazy" style={{ width: 34, height: 34, objectFit: 'contain' }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: '#fff' }}>
                      {b.name} <small style={{ fontWeight: 600, color: 'var(--kg-text-dim)' }}>niv. {b.level} · {b.hp.toLocaleString('fr-FR')} PV</small>
                    </div>
                    <div className="tabular-nums" style={{ fontSize: 10.5, color: 'var(--kg-text-muted)', marginTop: 2 }}>
                      {isLocked(b) ? 'Invulnérable tant que sa mécanique n’est pas faite' : ELEMENTS.map((e, i) => (
                        <span key={e} style={b.res[e] === weakest ? { color: '#34d399', fontWeight: 800 } : undefined}>{i > 0 && ' · '}{e} {b.res[e]} %</span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bonus Purchase Priority Guide */}
        <div className="dodex-surface-quiet" style={{ padding: 15, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <span className="font-dofus" style={{ fontSize: 14.5, fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Shield size={15} style={{ color: 'var(--kg-accent)' }} />
              Priorités d'achat des bonus (avis général)
            </span>
            <SectionNav variant="studio-seg-track" label="Archétype">
              {(
                [
                  { id: 'distance', label: 'Distance' },
                  { id: 'melee', label: 'Mêlée' },
                  { id: 'tank', label: 'Tank / Panda' },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setArchetype(a.id)}
                  className={`studio-seg-tab ${archetype === a.id ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: 10.5 }}
                >
                  {a.label}
                </button>
              ))}
            </SectionNav>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {DREAM_BONUS_PRIORITIES[archetype].map((p) => (
              <div
                key={p.stat}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.025)',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 800, color: '#fff' }}>{p.stat}</span>
                  <span className="dofus-badge dofus-badge-gold">{p.priority}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--kg-text-muted)', marginTop: 4 }}>{p.why}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
