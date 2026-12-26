import { FilterGroup } from './EclipseNav';
import React, { useEffect, useMemo, useState } from 'react';
import { Search, TrendingUp } from 'lucide-react';
import { Coins, Loader2, Sparkles } from './DofusGlyphs';
import { RUNE_WEIGHT_MAP } from '../data/runeWeights';
import { DOFUS_UI_ICONS } from '../data/uiIcons';
import { LiveItemDetail, searchEquipmentItems } from '../services/dofusdb';
import { CoordChip } from './CoordChip';

interface BrisageViewProps {
  onTravel: (x: number, y: number, label?: string) => void;
}

export const BrisageView: React.FC<BrisageViewProps> = ({ onTravel }) => {
  const [itemSearch, setItemSearch] = useState('Anneau');
  const [itemResults, setItemResults] = useState<LiveItemDetail[]>([]);
  const [searchingItems, setSearchingItems] = useState(false);
  const [selectedItem, setSelectedItem] = useState<LiveItemDetail | null>(null);
  const [craftCost, setCraftCost] = useState<number>(180000);
  const [brisageCoeff, setBrisageCoeff] = useState<number>(250);
  const [focusCharId, setFocusCharId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      setSearchingItems(true);
      searchEquipmentItems(itemSearch.trim() || 'Anneau', [], { maxLevel: 200, limit: 16 })
        .then(({ items: res }) => {
          if (!active) return;
          setItemResults(res.slice(0, 14));
          if (!selectedItem && res.length > 0) setSelectedItem(res[0]);
        })
        .finally(() => {
          if (active) setSearchingItems(false);
        });
    }, 280);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [itemSearch]);

  const brisageAnalysis = useMemo(() => {
    if (!selectedItem) return null;
    const lvlFactor = Math.max(1, selectedItem.level) / 200;
    const lines = Object.entries(selectedItem.numericStats || {})
      .map(([cidStr, maxRoll]) => ({ charId: Number(cidStr), val: Number(maxRoll) }))
      .filter(({ charId, val }) => val > 0 && Boolean(RUNE_WEIGHT_MAP[charId]))
      .map(({ charId, val }) => {
        const spec = RUNE_WEIGHT_MAP[charId];
        const avgJet = Math.max(1, Math.round(val * 0.88));
        const rawSink = avgJet * spec.weight * (0.65 + 0.55 * lvlFactor);
        return {
          charId,
          label: spec.label,
          avgJet,
          rawSink,
          pricePerSink: spec.defaultPricePerSink,
        };
      });

    const totalRawSink = lines.reduce((acc, l) => acc + l.rawSink, 0);
    const coeffMult = Math.max(0.05, brisageCoeff / 100);

    let estimatedRuneValue = 0;
    if (focusCharId) {
      const target = lines.find((l) => l.charId === focusCharId);
      if (target) {
        const effectiveSink = (target.rawSink + (totalRawSink - target.rawSink) * 0.5) * coeffMult;
        estimatedRuneValue = Math.round(effectiveSink * target.pricePerSink);
      }
    } else {
      estimatedRuneValue = Math.round(
        lines.reduce((acc, l) => acc + l.rawSink * coeffMult * l.pricePerSink, 0)
      );
    }

    const netProfit = estimatedRuneValue - craftCost;
    const roiPct = craftCost > 0 ? Math.round((netProfit / craftCost) * 100) : 0;
    const breakEvenCoeff =
      estimatedRuneValue > 0
        ? Math.max(10, Math.round((craftCost / (estimatedRuneValue / coeffMult)) * 100))
        : 0;

    return { lines, estimatedRuneValue, netProfit, roiPct, breakEvenCoeff };
  }, [selectedItem, brisageCoeff, craftCost, focusCharId]);

  return (
    <div className="anim-fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 24 }}>
      <div className="dodex-page-header" style={{ padding: '2px 2px 14px' }}>
        <h2
          className="font-dofus"
          style={{ fontSize: 21, fontWeight: 800, color: '#faf9fd', display: 'flex', alignItems: 'center', gap: 9, letterSpacing: '-0.025em' }}
        >
          <img src={DOFUS_UI_ICONS.runeGaPa} alt="" style={{ width: 24, height: 24, objectFit: 'contain' }} />
          Brisage
        </h2>
        <p style={{ fontSize: 12, color: 'var(--kg-text-muted)', marginTop: 2 }}>
          Estimation à partir des jets DofusDB et de prix de runes moyens : vérifie les prix de ton HDV avant de briser.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 320px) minmax(0, 1fr)', gap: 14 }}>
        {/* Left: Live DofusDB Item Picker */}
        <div className="dodex-surface-quiet" style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#fff' }}>
            1. Choisis un objet à briser (DofusDB Live)
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--kg-text-dim)' }} />
            <input
              type="text"
              className="dofus-input"
              style={{ paddingLeft: 28, fontSize: 11.5 }}
              placeholder="Ex: Anneau, Botte, Ceinture…"
              value={itemSearch}
              onChange={(e) => setItemSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 420, overflowY: 'auto' }}>
            {searchingItems ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--kg-text-muted)', fontSize: 11.5 }}>
                <Loader2 size={15} style={{ animation: 'spin 1s linear infinite', display: 'inline', marginRight: 6 }} />
                Recherche DofusDB…
              </div>
            ) : (
              itemResults.map((it) => {
                const active = selectedItem?.id === it.id;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => {
                      setSelectedItem(it);
                      setFocusCharId(null);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 8px',
                      borderRadius: 9,
                      textAlign: 'left',
                      cursor: 'pointer',
                      border: active
                        ? '1px solid var(--kg-accent)'
                        : '1px solid rgba(255,255,255,0.06)',
                      background: active
                        ? 'color-mix(in srgb, var(--kg-accent) 16%, rgba(255,255,255,0.03))'
                        : 'rgba(255,255,255,0.02)',
                    }}
                  >
                    <img src={it.iconUrl} alt="" style={{ width: 28, height: 28, objectFit: 'contain', flexShrink: 0 }} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {it.name}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--kg-text-muted)' }}>Niv. {it.level}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Simulator & ROI */}
        <div className="dodex-surface-quiet" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {selectedItem && brisageAnalysis ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img src={selectedItem.iconUrl} alt="" style={{ width: 42, height: 42, objectFit: 'contain' }} />
                  <div>
                    <div className="font-dofus" style={{ fontSize: 16.5, fontWeight: 800, color: '#fff' }}>
                      {selectedItem.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--kg-text-muted)' }}>
                      Niv. {selectedItem.level} • Atelier Concasseur Bonta [-30, -57]
                    </div>
                  </div>
                </div>
                <CoordChip x={-30} y={-57} label="Concasseur Bonta" onTravel={onTravel} compact />
              </div>

              {/* Controls: Craft Cost + Coeff Slider */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--kg-text-muted)', display: 'block', marginBottom: 4 }}>
                    Coût de craft / achat (Kamas)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    className="dofus-input tabular-nums"
                    value={craftCost}
                    onChange={(e) => setCraftCost(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>
                    <span style={{ color: 'var(--kg-text-muted)' }}>Coefficient de brisage estimé</span>
                    <span className="tabular-nums" style={{ color: 'var(--kg-accent)' }}>{brisageCoeff}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={1500}
                    step={10}
                    value={brisageCoeff}
                    onChange={(e) => setBrisageCoeff(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--kg-accent)' }}
                  />
                </div>
              </div>

              {/* Focus Selection */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--kg-text-muted)', marginBottom: 6 }}>
                  Option Focus (clique sur une ligne pour concentrer 50 % du poids des autres lignes dessus) :
                </div>
                <FilterGroup label="Focus de brisage" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => setFocusCharId(null)}
                    aria-pressed={focusCharId === null} className={`dofus-btn ${focusCharId === null ? 'dofus-btn-primary' : ''}`}
                    style={{ padding: '4px 9px', fontSize: 11 }}
                  >
                    Sans Focus (Global)
                  </button>
                  {brisageAnalysis.lines.map((line) => (
                    <button
                      key={line.charId}
                      type="button"
                      onClick={() => setFocusCharId(line.charId)}
                      aria-pressed={focusCharId === line.charId} className={`dofus-btn ${focusCharId === line.charId ? 'dofus-btn-primary' : ''}`}
                      style={{ padding: '4px 9px', fontSize: 11 }}
                    >
                      Focus {line.label} ({line.avgJet})
                    </button>
                  ))}
                </FilterGroup>
              </div>

              {/* Big KPI Result Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 11, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ fontSize: 10, color: 'var(--kg-text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Valeur Runes estimée
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 19, fontWeight: 800, color: '#fbbf24', marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Coins size={15} />
                    {brisageAnalysis.estimatedRuneValue.toLocaleString('fr-FR')} k
                  </div>
                </div>
                <div
                  style={{
                    padding: 12,
                    borderRadius: 11,
                    background: brisageAnalysis.netProfit >= 0 ? 'rgba(16,185,129,0.1)' : 'rgba(244,63,94,0.1)',
                    border: `1px solid ${brisageAnalysis.netProfit >= 0 ? 'rgba(16,185,129,0.35)' : 'rgba(244,63,94,0.35)'}`,
                  }}
                >
                  <div style={{ fontSize: 10, color: 'var(--kg-text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Bénéfice Net / ROI
                  </div>
                  <div
                    className="tabular-nums"
                    style={{
                      fontSize: 19,
                      fontWeight: 800,
                      color: brisageAnalysis.netProfit >= 0 ? '#34d399' : '#fb7185',
                      marginTop: 3,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <TrendingUp size={15} />
                    {brisageAnalysis.netProfit >= 0 ? '+' : ''}
                    {brisageAnalysis.netProfit.toLocaleString('fr-FR')} k ({brisageAnalysis.roiPct}%)
                  </div>
                </div>
                <div style={{ padding: 12, borderRadius: 11, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ fontSize: 10, color: 'var(--kg-text-dim)', fontWeight: 700, textTransform: 'uppercase' }}>
                    Coeff min. rentable
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 19, fontWeight: 800, color: '#c4b5fd', marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Sparkles size={15} />
                    {brisageAnalysis.breakEvenCoeff}%
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div style={{ padding: 30, textAlign: 'center', color: 'var(--kg-text-muted)' }}>
              Sélectionne un équipement à gauche pour estimer sa rentabilité au brisage.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
