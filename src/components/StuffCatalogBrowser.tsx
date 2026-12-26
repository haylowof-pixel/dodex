import { SectionNav, ChoicePanel } from './EclipseNav';
import React, { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Filter, RotateCcw, Search, Star } from 'lucide-react';
import { Coins, Sparkles } from './DofusGlyphs';
import { DOFUS_CLASSES, getClassById } from '../data/classes';
import {
  META_STUFFS,
  MetaStuff,
  requiredLevel,
  STUFF_METHOD,
} from '../data/metaStuffs';
import { DOFUS_STAT_ICONS, DOFUS_UI_ICONS } from '../data/uiIcons';
import { useStuffStats } from '../utils/useStuffStats';

interface StuffCatalogBrowserProps {
  selectedClassId: number;
  onSelectClass: (classId: number) => void;
  onOpenBuildInStudio: (stuffId: string, lowCost?: boolean) => void;
  onAskAi: (prompt: string) => void;
  playerLevel: number;
  onOpenExternal: (url: string) => void;
}

const LEVEL_BRACKETS = [0, ...new Set(META_STUFFS.map((s) => s.levelBracket))];

const ELEMENT_CHIPS: Array<{ key: string; label: string; icon?: string; color: string }> = [
  { key: 'Tous', label: 'Tous', color: '#e2e8f0' },
  { key: 'Multi', label: 'Multi', icon: DOFUS_STAT_ICONS.crit, color: '#f472b6' },
  { key: 'Terre', label: 'Terre', icon: DOFUS_STAT_ICONS.strength, color: '#d97706' },
  { key: 'Feu', label: 'Feu', icon: DOFUS_STAT_ICONS.intelligence, color: '#ef4444' },
  { key: 'Eau', label: 'Eau', icon: DOFUS_STAT_ICONS.chance, color: '#38bdf8' },
  { key: 'Air', label: 'Air', icon: DOFUS_STAT_ICONS.agility, color: '#34d399' },
  { key: 'Tank', label: 'Tank', icon: DOFUS_STAT_ICONS.resNeutral, color: '#94a3b8' },
];

const BUDGET_CHIPS: Array<{ key: 'Tous' | MetaStuff['budget']; label: string }> = [
  { key: 'Tous', label: 'Avec ou sans Dofus' },
  { key: 'Sans Dofus', label: 'Sans Dofus' },
  { key: 'Avec Dofus', label: 'Avec Dofus' },
];

// huzounet.fr ne propose que ces paliers ; on ouvre leur page filtrée sans rien recopier.
const HUZ_LEVELS = [20, 40, 60, 80, 110, 130, 160, 180, 199, 200];
const HUZ_TAGS: Record<string, string> = { Multi: 'multi', Terre: 'terre', Feu: 'feu', Eau: 'eau', Air: 'air', Tank: 'tank' };

function huzounetUrl(className: string, level: number, element: string): string {
  const slug = className.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const step = [...HUZ_LEVELS].reverse().find((l) => l <= level) ?? HUZ_LEVELS[0];
  const tag = HUZ_TAGS[element];
  return `https://huzounet.fr/equipments?classes=${slug}&level=${step}${tag ? `&tags=${tag}` : ''}`;
}

function getElementStyle(element: MetaStuff['element']): { color: string; bg: string; icon: string } {
  if (element.includes('Multi')) return { color: '#f472b6', bg: 'rgba(244,114,182,0.12)', icon: DOFUS_STAT_ICONS.crit };
  if (element.includes('Terre')) return { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', icon: DOFUS_STAT_ICONS.strength };
  if (element.includes('Feu')) return { color: '#f87171', bg: 'rgba(248,113,113,0.12)', icon: DOFUS_STAT_ICONS.intelligence };
  if (element.includes('Eau')) return { color: '#38bdf8', bg: 'rgba(56,189,248,0.12)', icon: DOFUS_STAT_ICONS.chance };
  if (element.includes('Air')) return { color: '#34d399', bg: 'rgba(52,211,153,0.12)', icon: DOFUS_STAT_ICONS.agility };
  return { color: '#cbd5e1', bg: 'rgba(148,163,184,0.14)', icon: DOFUS_STAT_ICONS.resNeutral };
}

function getBudgetStyle(budget: MetaStuff['budget']): { color: string; bg: string } {
  if (budget === 'Sans Dofus') return { color: '#6ee7b7', bg: 'rgba(16,185,129,0.13)' };
  return { color: '#fcd34d', bg: 'rgba(245,158,11,0.15)' };
}

export const StuffCatalogBrowser: React.FC<StuffCatalogBrowserProps> = ({
  selectedClassId,
  onSelectClass,
  onOpenBuildInStudio,
  onAskAi,
  playerLevel,
  onOpenExternal,
}) => {
  const [bracket, setBracket] = useState<number>(0);
  const [elementFilter, setElementFilter] = useState<string>('Tous');
  const [budgetFilter, setBudgetFilter] = useState<'Tous' | MetaStuff['budget']>('Tous');
  const [query, setQuery] = useState<string>('');
  const [onlyWearable, setOnlyWearable] = useState<boolean>(false);

  const activeClass = getClassById(selectedClassId);

  const bracketCounts = useMemo(() => {
    const map = new Map<number, number>();
    let total = 0;
    for (const s of META_STUFFS) {
      map.set(s.levelBracket, (map.get(s.levelBracket) || 0) + 1);
      total++;
    }
    map.set(0, total);
    return map;
  }, []);

  const filteredBuilds = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = META_STUFFS.filter((s) => {
      if (bracket !== 0 && s.levelBracket !== bracket) return false;
      if (elementFilter !== 'Tous' && !s.element.toLowerCase().includes(elementFilter.toLowerCase())) {
        return false;
      }
      if (budgetFilter !== 'Tous' && s.budget !== budgetFilter) return false;
      if (onlyWearable && requiredLevel(s) > playerLevel) return false;
      if (q) {
        const hay = [
          s.name,
          s.tagline,
          s.element,
          String(s.levelBracket),
          ...s.items.map((i) => i.name),
          ...s.dofusSlots.map((d) => d.name),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Le plus haut équipement portable d'abord, puis ceux des niveaux à venir.
    const rank = (s: MetaStuff) => (requiredLevel(s) <= playerLevel ? -s.levelBracket : s.levelBracket);
    return list.sort((a, b) => rank(a) - rank(b));
  }, [bracket, elementFilter, budgetFilter, onlyWearable, playerLevel, query]);

  const { stats: realStats, failed: statsFailed } = useStuffStats(META_STUFFS);

  const hasActiveFilters =
    bracket !== 0 || elementFilter !== 'Tous' || budgetFilter !== 'Tous' || onlyWearable || query.trim().length > 0;

  const resetFilters = () => {
    setBracket(0);
    setElementFilter('Tous');
    setBudgetFilter('Tous');
    setOnlyWearable(false);
    setQuery('');
  };

  return (
    <div className="anim-fade-up gear-catalog" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="ec-filterbar">
        <ChoicePanel label="Classe" value={selectedClassId} onSelect={onSelectClass} columns={4}
          options={DOFUS_CLASSES.map(c => ({id:c.id,label:c.name,icon:<img src={c.symbolUrl} alt=""/>}))}/>
        <ChoicePanel label="Niveau" value={bracket} onSelect={setBracket} columns={3}
          options={LEVEL_BRACKETS.map(id => ({id,label:id ? 'Niv. '+id : 'Tous niveaux',badge:bracketCounts.get(id) || 0}))}/>
        <ChoicePanel label="Élément" value={elementFilter} onSelect={setElementFilter} columns={3}
          options={ELEMENT_CHIPS.map(el => ({id:el.key,label:el.label,icon:el.icon && <img src={el.icon} alt=""/>}))}/>
        <ChoicePanel label="Dofus" value={budgetFilter} onSelect={setBudgetFilter}
          options={BUDGET_CHIPS.map(b => ({id:b.key,label:b.label}))}/>
        <button type="button" className="ec-rec" aria-pressed={onlyWearable} onClick={() => setOnlyWearable(v => !v)}
          title={'Seulement les équipements portables au niveau '+playerLevel}>
          Mon niveau ({playerLevel})
        </button>
        <label className="ec-search"><Search size={14}/>
          <input type="search" aria-label="Rechercher un équipement" placeholder="Panoplie, objet, Dofus…" value={query} onChange={e => setQuery(e.target.value)}/>
        </label>
        {hasActiveFilters && <button className="ec-reset" type="button" onClick={resetFilters} title="Réinitialiser les filtres" aria-label="Réinitialiser les filtres"><RotateCcw size={15}/></button>}
      </div>
        {/* Active Class Tactical Summary */}
        <div
          className="dodex-surface-quiet gear-profile"
          style={{
            padding: '10px 12px',
            borderRadius: 10,
            borderLeft: `3px solid ${activeClass.color}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, flex: '1 1 360px', minWidth: 0 }}>
            <img
              src={activeClass.unityAvatarUrl}
              alt={activeClass.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = activeClass.symbolUrl;
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                objectFit: 'cover',
                border: `1.5px solid ${activeClass.color}88`,
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                <span className="font-dofus" style={{ fontSize: 14.5, fontWeight: 800, color: '#fff' }}>
                  {activeClass.name}
                </span>
                {activeClass.roles.map((role) => (
                  <span
                    key={role}
                    style={{
                      fontSize: 9.5,
                      fontWeight: 700,
                      padding: '1.5px 6px',
                      borderRadius: 99,
                      background: `${activeClass.color}1c`,
                      color: activeClass.color,
                      border: `1px solid ${activeClass.color}40`,
                    }}
                  >
                    {role}
                  </span>
                ))}
              </div>
              <p style={{ fontSize: 11.5, color: 'var(--kg-text-muted)', marginTop: 3, lineHeight: 1.4 }}>
                {STUFF_METHOD}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="dofus-btn"
              style={{ padding: '6px 10px', fontSize: 11 }}
              onClick={() =>
                onAskAi(
                  `Conseille-moi le meilleur stuff Dofus 3 Unity pour un ${activeClass.name}${
                    bracket ? ` niveau ${bracket}` : ''
                  } ${elementFilter === 'Tous' ? '' : `(élément ${elementFilter}) `}avec les noms exacts des équipements et des Dofus/trophées.`
                )
              }
            >
              <Sparkles size={12} style={{ color: 'var(--kg-secondary)' }} /> Sur-mesure IA
            </button>
            <button type="button" className="dofus-btn" style={{ padding: '6px 10px', fontSize: 11 }}
              title="Ouvre huzounet.fr dans ton navigateur, avec ta classe, ton niveau et l'élément choisi"
              onClick={() => onOpenExternal(huzounetUrl(activeClass.name, bracket || playerLevel, elementFilter))}>
              <ExternalLink size={12} /> Stuffs sur Huzounet
            </button>
          </div>
        </div>

      {/* 3. RESULTS COUNT & BUILD CARDS GRID */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px', flexWrap: 'wrap', gap: 6 }}>
        <div style={{ fontSize: 11.5, color: 'var(--kg-text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Filter size={12} style={{ color: 'var(--kg-accent)' }} />
          <span>
            <strong style={{ color: '#fff' }}>{filteredBuilds.length}</strong> stuff{filteredBuilds.length > 1 ? 's' : ''} affiché
            {filteredBuilds.length > 1 ? 's' : ''}
            {bracket !== 0 ? ` • Palier Niv. ${bracket}` : ' • Tous niveaux (20 → 200)'}
          </span>
        </div>
        <span style={{ fontSize: 11, color: 'var(--kg-text-dim)' }}>
          Survole les objets pour voir leurs détails. Clique sur un titre pour ouvrir le Studio.
        </span>
      </div>

      {filteredBuilds.length === 0 ? (
        <div
          className="dofus-panel"
          style={{
            padding: 28,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <img src={DOFUS_UI_ICONS.equipmentHat} alt="" style={{ width: 38, height: 38, opacity: 0.7 }} />
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#fff' }}>
            Aucun stuff ne correspond exactement à ces filtres
          </div>
          <p style={{ fontSize: 11.5, color: 'var(--kg-text-muted)', maxWidth: 420 }}>
            Essaie d&apos;élargir la tranche de niveau — tous les builds du catalogue peuvent aussi être personnalisés librement dans le Studio.
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="dofus-btn dofus-btn-primary" onClick={resetFilters}>
              <RotateCcw size={12} /> Afficher tous les stuffs
            </button>
            <button
              type="button"
              className="dofus-btn"
              onClick={() =>
                onAskAi(
                  `Propose un stuff précis Dofus 3 Unity pour ${activeClass.name}${
                    bracket ? ` niveau ${bracket}` : ''
                  }${elementFilter !== 'Tous' ? ` élément ${elementFilter}` : ''}.`
                )
              }
            >
              <Sparkles size={12} /> Générer avec l&apos;Oracle IA
            </button>
          </div>
        </div>
      ) : (
        <div
          className="stagger-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
            gap: 12,
          }}
        >
          {filteredBuilds.map((stuff) => {
            const elStyle = getElementStyle(stuff.element);
            const budStyle = getBudgetStyle(stuff.budget);
            const st = realStats?.get(stuff.id);
            const main = st && ([['Force', st.str], ['Intel', st.int], ['Chance', st.cha], ['Agi', st.agi]] as const).reduce((a, x) => (x[1] > a[1] ? x : a));

            return (
              <div
                key={stuff.id}
                className="dofus-panel card-lift gear-build"
                style={{
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                  border: '1px solid rgba(255,255,255,0.075)',
                }}
              >
                {/* Card Top Badges */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: 10.5,
                          fontWeight: 800,
                          padding: '2px 7px',
                          borderRadius: 6,
                          background: 'rgba(255,255,255,0.08)',
                          color: '#fff',
                        }}
                      >
                        Dès niv. {requiredLevel(stuff)}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 6,
                          background: elStyle.bg,
                          color: elStyle.color,
                        }}
                      >
                        <img src={elStyle.icon} alt="" style={{ width: 11, height: 11, objectFit: 'contain' }} />
                        {stuff.element}
                      </span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 6,
                          background: budStyle.bg,
                          color: budStyle.color,
                        }}
                      >
                        {stuff.budget}
                      </span>
                    </div>

                  </div>

                  {/* Title & Tagline */}
                  <div>
                    <div
                      className="font-dofus"
                      style={{ fontSize: 14, fontWeight: 800, color: '#fff', lineHeight: 1.25 }}
                    >
                      <button type="button" className="gear-title" onClick={() => onOpenBuildInStudio(stuff.id, false)}>
                        {stuff.name}
                      </button>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--kg-text-muted)', marginTop: 2, lineHeight: 1.35 }}>
                      {stuff.tagline}
                    </div>
                  </div>

                  {/* Official Dofus Stats Strip */}
                  <div
                    className="dodex-surface-quiet tabular-nums"
                    style={{
                      padding: '6px 9px',
                      borderRadius: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 8,
                      fontSize: 13.5,
                      fontWeight: 800,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#60a5fa' }}>
                        <img src={DOFUS_STAT_ICONS.pa} alt="" style={{ width: 13, height: 13 }} />
                        {st?.pa ?? '…'} PA
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#4ade80' }}>
                        <img src={DOFUS_STAT_ICONS.pm} alt="" style={{ width: 13, height: 13 }} />
                        {st?.pm ?? '…'} PM
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#facc15' }}>
                        <img src={DOFUS_STAT_ICONS.po} alt="" style={{ width: 13, height: 13 }} />
                        +{st?.po ?? '…'} PO
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#f87171' }}>
                        <img src={DOFUS_STAT_ICONS.vitality} alt="PV" style={{ width: 13, height: 13 }} />
                        {st ? st.vit.toLocaleString('fr-FR') + ' PV' : '…'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#f472b6' }}>
                        <img src={DOFUS_STAT_ICONS.crit} alt="Crit" style={{ width: 13, height: 13 }} />
                        {st ? '+' + st.crit + '%' : '…'}
                      </span>
                    </div>
                    <span style={{ fontSize: 10.5, color: 'var(--kg-text-muted)', fontWeight: 600 }}>
                      {statsFailed ? 'Stats indisponibles (DofusDB injoignable)' : st && main ? `${main[1]} ${main[0]} • ${st.puiss} Puiss` : 'Calcul…'}
                    </span>
                  </div>

                  {/* Gear & Dofus Icons Preview */}
                  <div className="gear-rack" style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                    {stuff.items.slice(0, 8).map((item) => (
                      <div
                        key={`${stuff.id}-${item.slot}`}
                        className="gear-piece"
                        data-description={`${item.name} (${item.slot} • Niv. ${item.level}${item.exo ? ` • Exo ${item.exo}` : ''})`}
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 7,
                          background: 'rgba(0,0,0,0.45)',
                          border: '1px solid rgba(255,255,255,0.09)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <span className="gear-icon">
                          <img
                            src={item.iconUrl}
                            alt={item.name}
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (img.dataset.fb !== '1') {
                                img.dataset.fb = '1';
                                img.src = DOFUS_UI_ICONS.equipmentShield;
                              }
                            }}
                            style={{ width: 24, height: 24, objectFit: 'contain' }}
                          />
                          {item.exo && (
                            <span
                              style={{
                                position: 'absolute',
                                top: -3,
                                right: -3,
                                fontSize: 7,
                                fontWeight: 800,
                                padding: '0 3px',
                                borderRadius: 4,
                                background: 'var(--kg-accent)',
                                color: 'var(--kg-on-accent, #08080c)',
                                lineHeight: 1.35,
                              }}
                            >
                              {item.exo.slice(0, 2)}
                            </span>
                          )}
                        </span>
                      </div>
                    ))}
                    <div style={{ width: 1, height: 22, background: 'rgba(255,255,255,0.08)', margin: '0 2px' }} />
                    {stuff.dofusSlots.slice(0, 4).map((d) => (
                      <div
                        key={`${stuff.id}-dofus-${d.dofusdbId}`} className="gear-piece"
                        data-description={d.name}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 99,
                          background: 'rgba(255,255,255,0.04)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <img
                          src={d.iconUrl}
                          alt={d.name}
                          style={{ width: 20, height: 20, objectFit: 'contain' }}
                        />
                      </div>
                    ))}
                  </div>

                  {/* Why Meta */}
                  {st && st.warnings.length > 0 && (
                    <p role="alert" style={{ margin: 0, fontSize: 11, color: '#fbbf24', lineHeight: 1.4 }}>
                      ⚠ Impossible tel quel : {st.warnings.join(' ; ')}.
                    </p>
                  )}

                  {st && st.points.length > 0 && (
                    <p style={{ margin: 0, fontSize: 11, color: 'var(--kg-text-muted)', lineHeight: 1.4 }}>
                      Points à placer : {st.points.join(' ; ')}.
                    </p>
                  )}

                  {st?.note && (
                    <p style={{ margin: 0, fontSize: 11, color: '#fbbf24', lineHeight: 1.4 }}>⚠ {st.note}</p>
                  )}

                </div>

                {/* Card Footer: Compatible Classes + Action Buttons */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 6, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 10, color: 'var(--kg-text-dim)' }}>
                      {st ? `Rés N/T/F/E/A : ${st.resNeutre}/${st.resTerre}/${st.resFeu}/${st.resEau}/${st.resAir} %` : ''}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: stuff.budget === 'Avec Dofus' ? '1fr auto' : '1fr', gap: 6 }}>
                    <button
                      type="button"
                      className="dofus-btn gear-open"
                      style={{
                        justifyContent: 'center',
                        padding: '7px 10px',
                        fontSize: 11.5,
                        background: 'color-mix(in srgb, var(--kg-accent) 18%, var(--kg-bg-elevated))',
                        borderColor: 'color-mix(in srgb, var(--kg-accent) 44%, rgba(255,255,255,0.12))',
                        color: '#fff',
                      }}
                      onClick={() => onOpenBuildInStudio(stuff.id, false)}
                    >
                      Ouvrir dans le Studio <ArrowRight size={13} />
                    </button>
                    {stuff.budget === 'Avec Dofus' && <button
                      type="button"
                      className="dofus-btn dofus-btn-accent gear-budget"
                      style={{ padding: '7px 10px', fontSize: 11 }}
                      title="Ouvrir le stuff calculé sans Dofus, avec des trophées"
                      onClick={() => onOpenBuildInStudio(stuff.id, true)}
                    >
                      <Coins size={12} /> Sans Dofus
                    </button>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
