import { OcreTrackerView } from './OcreTrackerView';
import { SectionNav } from './EclipseNav';
import { guides, guidesTab } from './NavigationItems';
import './GuidesHubView.css';
import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Upload } from 'lucide-react';
import { CheckCircle2, ChevronLeft, ChevronRight, Circle, Loader2, PanelRight } from './DofusGlyphs';
import {
  ActiveGuideFocus,
  CharacterProfile,
  CustomGuide,
  DofusCategory,
  LiveQuestSummary,
} from '../types/dofus';
import { DOFUS_ROADMAPS } from '../data/roadmaps';
import { PROGRESSION_GUIDES } from '../data/progressionGuides';
import { DOFUS_UI_ICONS, getOfficialQuestCategoryIcon } from '../data/uiIcons';
import { fetchQuestCategories, fetchQuestsByCategory } from '../services/dofusdb';
import { buildSeriesQuestsFromRoadmap, sortCategoryQuests } from '../services/questGuideEngine';
import { DofusRoadmapsView } from './DofusRoadmapsView';
import { AllQuestsView } from './AllQuestsView';
import { BeginnerGuideView } from './BeginnerGuideView';
import { QuestStepGuidePanel } from './QuestStepGuidePanel';
import { GanymedeLivePlayer } from './GanymedeLiveGuideView';
import { TougliLivePlayer } from './TougliGuideView';
import { fetchGanymedeCatalog, GanymedeGuideSummary } from '../services/ganymede';
import { fetchTougliCatalog, TougliGuideSummary } from '../services/tougli';
import { GuideGoal, GuideLibrary } from './GuideLibrary';
import { CoordChip } from './CoordChip';

export type GuidesSubSection = 'active' | 'library' | 'ganymede' | 'tougli' | 'dofus' | 'series' | 'all-quests' | 'beginner' | 'custom' | 'ocre';

const ALL_CURATED = [...DOFUS_ROADMAPS, ...PROGRESSION_GUIDES];

interface GuidesHubViewProps {
  profile: CharacterProfile;
  customGuides: CustomGuide[];
  guideFocus: ActiveGuideFocus;
  activeSection: GuidesSubSection;
  selectedRoadmapId: string | null;
  activeCategorySeries: { id: number; name: string } | null;
  onChangeSection: (section: GuidesSubSection) => void;
  onChangeGuideFocus: (focus: ActiveGuideFocus) => void;
  onSelectRoadmap: (id: string | null) => void;
  onSelectCategorySeries: (cat: { id: number; name: string } | null) => void;
  onAddCustomGuide: (guide: Omit<CustomGuide, 'id' | 'createdAt'>) => void;
  onDeleteCustomGuide: (id: string) => void;
  onToggleQuest: (questId: number) => void;
  onToggleAchievement: (achievementId: string) => void;
  onSetQuestsCompleted: (questIds: number[], completed: boolean) => void;
  onToggleStep: (stepId: string) => void;
  onSetStepsCompleted: (stepIds: string[], completed: boolean) => void;
  onTogglePin: (questId: number) => void;
  onTravel: (x: number, y: number, label?: string) => void;
  onOpenLiveQuest: (questId: number, dplnSlug?: string) => void;
  onFollowInHud: (focus: ActiveGuideFocus) => void;
  onAskAi: (prompt: string) => void;
  onOpenExternal: (url: string) => void;
  onOpenStuffs: () => void;
}

export const GuidesHubView: React.FC<GuidesHubViewProps> = ({
  profile,
  customGuides,
  guideFocus,
  activeSection,
  selectedRoadmapId,
  activeCategorySeries,
  onChangeSection,
  onChangeGuideFocus,
  onSelectRoadmap,
  onSelectCategorySeries,
  onAddCustomGuide,
  onDeleteCustomGuide,
  onToggleQuest,
  onToggleAchievement,
  onSetQuestsCompleted,
  onToggleStep,
  onSetStepsCompleted,
  onTogglePin,
  onTravel,
  onOpenLiveQuest,
  onFollowInHud,
  onAskAi,
  onOpenExternal,
  onOpenStuffs,
}) => {
  const [categories, setCategories] = useState<DofusCategory[]>([]);
  const [gpGuides, setGpGuides] = useState<GanymedeGuideSummary[]>([]);
  const [tougliGuides, setTougliGuides] = useState<TougliGuideSummary[]>([]);
  const [catSeriesQuests, setCatSeriesQuests] = useState<LiveQuestSummary[]>([]);
  const [loadingCatSeries, setLoadingCatSeries] = useState(false);
  const [hideDoneInChain, setHideDoneInChain] = useState(false);
  const [goal, setGoal] = useState<GuideGoal>('');

  // Custom guide creator state
  const [showCreateGuide, setShowCreateGuide] = useState(false);
  const [newGuideName, setNewGuideName] = useState('');
  const [newGuideStepsText, setNewGuideStepsText] = useState('');

  // Anciennes rubriques (favoris, liens) : elles ouvrent la liste unique au bon endroit.
  useEffect(() => {
    if (activeSection === 'custom') setGoal('mine');
    else if (activeSection === 'series') setGoal('zone');
    else if (activeSection === 'dofus' && !selectedRoadmapId && !activeCategorySeries) setGoal('dofus');
  }, [activeSection, selectedRoadmapId, activeCategorySeries]);
  const showLibrary = ['library', 'ganymede', 'tougli', 'series', 'custom'].includes(activeSection) ||
    (activeSection === 'dofus' && !selectedRoadmapId && !activeCategorySeries);
  const openGuide = (next: ActiveGuideFocus) => { onChangeGuideFocus(next); onChangeSection('active'); };

  useEffect(() => {
    fetchQuestCategories().then(setCategories).catch(() => {});
    fetchGanymedeCatalog('gp').then(setGpGuides).catch(() => {});
    fetchTougliCatalog().then(setTougliGuides).catch(() => {});
  }, []);

  useEffect(() => {
    if (guideFocus.kind !== 'category') return;
    let mounted = true;
    setLoadingCatSeries(true);
    fetchQuestsByCategory(guideFocus.categoryId)
      .then((list) => {
        if (mounted) setCatSeriesQuests(sortCategoryQuests(list));
      })
      .catch(() => {
        if (mounted) setCatSeriesQuests([]);
      })
      .finally(() => {
        if (mounted) setLoadingCatSeries(false);
      });
    return () => {
      mounted = false;
    };
  }, [guideFocus.kind === 'category' ? guideFocus.categoryId : 0]);

  const activeRoadmap = useMemo(() => {
    if (guideFocus.kind === 'roadmap') {
      return ALL_CURATED.find((r) => r.id === guideFocus.roadmapId) || ALL_CURATED[0];
    }
    return ALL_CURATED.find((r) => r.id === profile.activeRoadmapId) || ALL_CURATED[0];
  }, [guideFocus, profile.activeRoadmapId]);

  const activeCustomGuide = useMemo(() => {
    if (guideFocus.kind !== 'custom') return null;
    return customGuides.find((g) => g.id === guideFocus.customGuideId) || null;
  }, [guideFocus, customGuides]);

  const activeSeriesData = useMemo(() => {
    if (guideFocus.kind === 'ganymede') {
      const matched = gpGuides.find((g) => g.id === guideFocus.guideId);
      return {
        pickerValue: `gany:${guideFocus.guideId}`,
        name: guideFocus.guideName || matched?.name || `Guide Ganymède #${guideFocus.guideId}`,
        iconUrl: matched?.node_image || DOFUS_UI_ICONS.guidesDofus,
        accent: 'var(--kg-accent)',
        quests: [] as Array<{ questId: number; name: string; level: number; zone: string; curatedQuest?: any }>,
      };
    }

    if (guideFocus.kind === 'tougli') {
      const matched = tougliGuides.find((g) => g.url === guideFocus.slug);
      return {
        pickerValue: `tougli:${guideFocus.slug}`,
        name: guideFocus.title || matched?.title || guideFocus.slug,
        iconUrl: matched?.imageUrl || DOFUS_UI_ICONS.dofusEmeraude,
        accent: 'var(--kg-accent)',
        quests: [] as Array<{ questId: number; name: string; level: number; zone: string; curatedQuest?: any }>,
      };
    }

    if (guideFocus.kind === 'category') {
      const catName =
        guideFocus.categoryName ||
        categories.find((c) => c.id === guideFocus.categoryId)?.name ||
        `Série #${guideFocus.categoryId}`;
      return {
        pickerValue: `cat:${guideFocus.categoryId}`,
        name: catName,
        iconUrl: getOfficialQuestCategoryIcon(catName),
        accent: 'var(--kg-accent)',
        quests: catSeriesQuests.map((q) => ({
          questId: q.id,
          name: q.name,
          level: q.levelMin,
          zone: catName,
          curatedQuest: undefined,
        })),
      };
    }

    if (guideFocus.kind === 'custom' && activeCustomGuide) {
      return {
        pickerValue: `custom:${activeCustomGuide.id}`,
        name: activeCustomGuide.name,
        iconUrl: DOFUS_UI_ICONS.questsScroll,
        accent: 'var(--kg-secondary)',
        quests: [] as Array<{ questId: number; name: string; level: number; zone: string; curatedQuest?: any }>,
      };
    }

    return {
      pickerValue: `roadmap:${activeRoadmap.id}`,
      name: activeRoadmap.name,
      iconUrl: activeRoadmap.iconUrl,
      accent: 'var(--kg-accent)',
      quests: buildSeriesQuestsFromRoadmap(activeRoadmap),
    };
  }, [guideFocus, activeRoadmap, activeCustomGuide, categories, catSeriesQuests, gpGuides, tougliGuides]);

  const activeQuestIndex = useMemo(() => {
    if (activeSeriesData.quests.length === 0) return 0;
    const requestedId =
      guideFocus.kind === 'roadmap' || guideFocus.kind === 'category' ? guideFocus.questId : undefined;
    if (requestedId) {
      const idx = activeSeriesData.quests.findIndex((q) => q.questId === requestedId);
      if (idx >= 0) return idx;
    }
    const firstPending = activeSeriesData.quests.findIndex(
      (q) => !profile.completedQuestIds.includes(q.questId)
    );
    return firstPending >= 0 ? firstPending : 0;
  }, [activeSeriesData.quests, guideFocus, profile.completedQuestIds]);

  const currentQuest = activeSeriesData.quests[activeQuestIndex];
  const fallbackQuestId =
    !currentQuest && (guideFocus.kind === 'roadmap' || guideFocus.kind === 'category')
      ? guideFocus.questId
      : undefined;
  const currentQuestId = currentQuest?.questId ?? fallbackQuestId;

  const doneCount = activeSeriesData.quests.filter((q) =>
    profile.completedQuestIds.includes(q.questId)
  ).length;
  const seriesPct = activeSeriesData.quests.length
    ? Math.round((doneCount / activeSeriesData.quests.length) * 100)
    : 0;

  const selectQuestAtIndex = (idx: number) => {
    const q = activeSeriesData.quests[idx];
    if (!q) return;
    if (guideFocus.kind === 'category') {
      onChangeGuideFocus({
        kind: 'category',
        categoryId: guideFocus.categoryId,
        categoryName: activeSeriesData.name,
        questId: q.questId,
      });
    } else {
      onChangeGuideFocus({
        kind: 'roadmap',
        roadmapId: activeRoadmap.id,
        questId: q.questId,
      });
    }
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuideName.trim()) return;
    const lines = newGuideStepsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const steps = (lines.length ? lines : ['Étape 1 — Parler au PNJ en [5,-18]']).map((line, i) => {
      const coords = [...line.matchAll(/\[(-?\d+)\s*,\s*(-?\d+)\]/g)].map((m) => ({
        x: Number(m[1]),
        y: Number(m[2]),
      }));
      return {
        id: `cg-step-${Date.now()}-${i}`,
        title: `Étape ${i + 1}`,
        description: line,
        coords: coords.length ? coords : undefined,
      };
    });
    onAddCustomGuide({
      name: newGuideName.trim(),
      author: profile.name,
      description: `${steps.length} étapes personnalisées`,
      steps,
    });
    setNewGuideName('');
    setNewGuideStepsText('');
    setShowCreateGuide(false);
  };

  const handleImportGuideJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const rawSteps: any[] = Array.isArray(parsed.steps) ? parsed.steps : [];
        const steps = rawSteps.map((s, idx) => {
          const text = String(s.description || s.text || s.web_text || s.name || `Étape ${idx + 1}`);
          const coords =
            Array.isArray(s.coords) && s.coords.length
              ? s.coords
              : typeof s.pos_x === 'number' && typeof s.pos_y === 'number'
                ? [{ x: s.pos_x, y: s.pos_y }]
                : [...text.matchAll(/\[(-?\d+)\s*,\s*(-?\d+)\]/g)].map((m) => ({
                    x: Number(m[1]),
                    y: Number(m[2]),
                  }));
          return {
            id: `imp-${Date.now()}-${idx}`,
            title: String(s.title || s.name || `Étape ${idx + 1}`),
            description: text.replace(/<[^>]+>/g, ''),
            coords: coords.length ? coords : undefined,
          };
        });
        if (steps.length > 0) {
          onAddCustomGuide({
            name: String(parsed.name || file.name.replace(/\.json$/i, '')),
            author: String(parsed.author || 'Communauté'),
            description: String(parsed.description || `${steps.length} étapes importées`),
            steps,
          });
        }
      } catch {
        // ignore
      }
    };
    reader.readAsText(file);
  };

  const personalActions = (
    <div className="personal-actions">
      <button
        type="button"
        className="dofus-btn dofus-btn-primary"
        onClick={() => setShowCreateGuide((v) => !v)}
      >
        <Plus size={15} /> {showCreateGuide ? 'Fermer le formulaire' : 'Créer un guide'}
      </button>
      <label className="dofus-btn" style={{ cursor: 'pointer' }}>
        <Upload size={13} /> Importer JSON
        <input type="file" accept=".json" className="guide-file" onChange={handleImportGuideJson} />
      </label>
    </div>
  );

  const createForm = showCreateGuide && (
    <form onSubmit={handleCreateCustom} className="anim-fade-up" style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <input
        type="text"
        className="dofus-input"
        placeholder="Nom de ton guide (ex: Circuit Quêtes Guilde, Farm Cania...)"
        value={newGuideName}
        onChange={(e) => setNewGuideName(e.target.value)}
        required
      />
      <textarea
        className="dofus-input"
        rows={4}
        style={{ resize: 'vertical', fontFamily: 'Inter, sans-serif' }}
        placeholder={'Une étape par ligne. Les coordonnées [x,y] deviennent automatiquement des boutons Auto-Travel !\nExemple :\nParler à Fallanster en [4,-19]\nAller chez Mériana en [-6,-3]'}
        value={newGuideStepsText}
        onChange={(e) => setNewGuideStepsText(e.target.value)}
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
        <button type="button" className="dofus-btn" onClick={() => setShowCreateGuide(false)}>
          Annuler
        </button>
        <button type="submit" className="dofus-btn dofus-btn-primary">
          Enregistrer
        </button>
      </div>
    </form>
  );

  return (
    <div className="anim-fade-up guides-hub" style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 24 }}>
      <SectionNav label="Guides et quêtes">
        {guides.map((sec) => {
          const active = guidesTab(activeSection).id === sec.id;
          return (
            <button type="button" key={sec.id} className={active ? 'active' : ''}
              onClick={() => {
                if (sec.id === 'library') { setGoal(''); onSelectCategorySeries(null); onSelectRoadmap(null); }
                onChangeSection(sec.id);
              }}>
              {sec.icon}{sec.label}
            </button>
          );
        })}
      </SectionNav>

      {/* =====================================================================
          RUBRIQUE 1: SUIVI ACTIF (2-COLUMN LIVE WALKTHROUGH COCKPIT!)
          ===================================================================== */}
      {activeSection === 'ocre' && <OcreTrackerView key={profile.id} profile={profile} onTravel={onTravel}/> }
      {showLibrary && (
        <GuideLibrary
          profile={profile} guideFocus={guideFocus} goal={goal} onGoal={setGoal}
          customGuides={customGuides} categories={categories} gpGuides={gpGuides} tougliGuides={tougliGuides}
          onOpen={openGuide}
          onFollowInHud={(f) => { onChangeGuideFocus(f); onFollowInHud(f); }}
          onDeleteCustom={onDeleteCustomGuide}
          onLearn={() => onChangeSection('beginner')}
          mineTools={<>{personalActions}{createForm}</>}
        />
      )}
      {activeSection === 'active' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Ganymède et Tougli ont leur propre en-tête */}
          {guideFocus.kind !== 'ganymede' && guideFocus.kind !== 'tougli' && (
            <div className="guide-now">
              <img src={activeSeriesData.iconUrl} alt="" />
              <div>
                <strong>{activeSeriesData.name}</strong>
                {activeSeriesData.quests.length > 0 && <small className="tabular-nums">{doneCount}/{activeSeriesData.quests.length} quêtes · {seriesPct}%</small>}
              </div>
              <button type="button" className="dofus-btn" onClick={() => onChangeSection('library')}>Changer de guide</button>
              {guideFocus.kind === 'roadmap' && (
                <button type="button" className="dofus-btn" onClick={() => { onSelectRoadmap(activeRoadmap.id); onChangeSection('dofus'); }}>Voir la fiche</button>
              )}
              <button type="button" className="dofus-btn dofus-btn-primary" onClick={() => onFollowInHud(guideFocus)}><PanelRight size={13} /> Suivre dans le HUD</button>
            </div>
          )}

          {/* Live Ganymède or Tougli Guide Playback */}
          {guideFocus.kind === 'ganymede' ? (
            <GanymedeLivePlayer
              guideId={guideFocus.guideId}
              onSetQuestsCompleted={onSetQuestsCompleted}
              profile={profile}
              mode="full"
              onChangeGuideFocus={onChangeGuideFocus}
              onTravel={onTravel}
              onOpenLiveQuest={(qid) => onOpenLiveQuest(qid)}
              onFollowInHud={onFollowInHud}
              onOpenExternal={onOpenExternal}
              onBrowseCatalog={() => onChangeSection('library')}
            />
          ) : guideFocus.kind === 'tougli' ? (
            <TougliLivePlayer
              slug={guideFocus.slug}
              requestedQuestId={guideFocus.questId}
              profile={profile}
              mode="full"
              onChangeGuideFocus={onChangeGuideFocus}
              onToggleQuest={onToggleQuest}
              onToggleAchievement={onToggleAchievement}
              onToggleStep={onToggleStep}
              onSetStepsCompleted={onSetStepsCompleted}
              onTravel={onTravel}
              onOpenLiveQuest={(qid) => onOpenLiveQuest(qid)}
              onFollowInHud={onFollowInHud}
              onOpenExternal={onOpenExternal}
              onAskAi={onAskAi}
              onBrowseCatalog={() => onChangeSection('library')}
            />
          ) : guideFocus.kind === 'custom' && activeCustomGuide ? (
            <div className="dofus-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <h3 className="font-dofus" style={{ fontSize: 16, color: '#fff' }}>{activeCustomGuide.name}</h3>
                  <div style={{ fontSize: 11, color: 'var(--kg-text-muted)' }}>
                    Par {activeCustomGuide.author} · {activeCustomGuide.steps.length} étapes
                  </div>
                </div>
                <button
                  type="button"
                  className="dofus-btn dofus-btn-accent"
                  onClick={() => onFollowInHud(guideFocus)}
                >
                  <PanelRight size={12} /> Lancer en HUD
                </button>
              </div>
              {activeCustomGuide.steps.map((st, idx) => {
                const done = profile.completedStepIds.includes(st.id);
                return (
                  <div
                    key={st.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 9,
                      background: 'rgba(0,0,0,0.32)',
                      border: done ? '1px solid rgba(52,211,153,0.35)' : '1px solid rgba(255,255,255,0.06)',
                      opacity: done ? 0.6 : 1,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleStep(st.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#fff',
                        textAlign: 'left',
                        flex: 1,
                      }}
                    >
                      {done ? <CheckCircle2 size={15} style={{ color: '#34d399', flexShrink: 0 }} /> : <Circle size={15} style={{ color: 'var(--kg-text-dim)', flexShrink: 0 }} />}
                      <span style={{ fontSize: 12, textDecoration: done ? 'line-through' : 'none' }}>
                        {idx + 1}. {st.description}
                      </span>
                    </button>
                    {st.coords && st.coords.length > 0 && (
                      <div style={{ display: 'flex', gap: 4 }}>
                        {st.coords.map((c, ci) => (
                          <CoordChip key={ci} x={c.x} y={c.y} onTravel={onTravel} compact />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* 2-Column Cockpit: Left = Series Chain, Right = Real Step-by-Step Guide */
            <div className="guides-cockpit-grid">
              {/* LEFT: STICKY SERIES QUEST CHAIN */}
              <div className="dofus-panel guides-chain-sticky" style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: '#fff' }}>
                    Série ({doneCount}/{activeSeriesData.quests.length})
                  </span>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--kg-text-muted)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={hideDoneInChain}
                      onChange={(e) => setHideDoneInChain(e.target.checked)}
                      style={{ accentColor: 'var(--kg-accent)' }}
                    />
                    À faire
                  </label>
                </div>

                <div className="dofus-progress-track" style={{ height: 4 }}>
                  <div className="dofus-progress-fill shimmer-bar" style={{ width: `${seriesPct}%` }} />
                </div>

                {loadingCatSeries ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 24, fontSize: 11, color: 'var(--kg-text-muted)' }}>
                    <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Chargement…
                  </div>
                ) : (
                  <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {activeSeriesData.quests.map((q, idx) => {
                      const done = profile.completedQuestIds.includes(q.questId);
                      if (hideDoneInChain && done) return null;
                      const isCurrent = idx === activeQuestIndex;
                      return (
                        <div
                          key={q.questId}
                          className="guide-row"
                          data-current={isCurrent}
                          onClick={() => selectQuestAtIndex(idx)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 6,
                            flexShrink: 0,
                            padding: '6px 8px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            background: isCurrent
                              ? 'color-mix(in srgb, var(--kg-accent) 18%, rgba(0,0,0,0.45))'
                              : 'rgba(255,255,255,0.025)',
                            border: isCurrent
                              ? '1px solid color-mix(in srgb, var(--kg-accent) 48%, transparent)'
                              : '1px solid transparent',
                            opacity: done && !isCurrent ? 0.52 : 1,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleQuest(q.questId);
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: done ? '#34d399' : 'var(--kg-text-dim)',
                                display: 'flex',
                                flexShrink: 0,
                              }}
                              title={done ? 'Marquer non terminée' : 'Valider cette quête'}
                            >
                              {done ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                            </button>
                            <button type="button" className="guide-title"
                              aria-current={isCurrent ? 'step' : undefined}
                              style={{
                                fontSize: 11,
                                fontWeight: isCurrent ? 700 : 500,
                                color: isCurrent ? '#fff' : 'var(--kg-text)',
                                textDecoration: done ? 'line-through' : 'none',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'normal',
                              }}
                            >
                              {idx + 1}. {q.name}
                            </button>
                          </div>
                          <span style={{ fontSize: 9.5, color: 'var(--kg-text-dim)', flexShrink: 0 }}>
                            N.{q.level}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* RIGHT: REAL ACTIONABLE STEP-BY-STEP WALKTHROUGH */}
              <div className="dofus-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {currentQuestId ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <img
                          src={activeSeriesData.iconUrl}
                          alt=""
                          style={{ width: 28, height: 28, objectFit: 'contain', flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--kg-accent)' }}>
                            {activeSeriesData.name} · Quête {activeQuestIndex + 1}/{Math.max(1, activeSeriesData.quests.length)}
                          </div>
                          <h3 className="font-dofus" style={{ fontSize: 17, fontWeight: 800, color: '#fff', marginTop: 1 }}>
                            {currentQuest?.name || `Quête #${currentQuestId}`}
                          </h3>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <button
                          type="button"
                          className="dofus-btn-icon"
                          style={{ width: 28, height: 28 }}
                          disabled={activeQuestIndex <= 0}
                          onClick={() => selectQuestAtIndex(Math.max(0, activeQuestIndex - 1))}
                          title="Quête précédente de la série"
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <button
                          type="button"
                          className="dofus-btn-icon"
                          style={{ width: 28, height: 28 }}
                          disabled={activeQuestIndex >= activeSeriesData.quests.length - 1}
                          onClick={() => selectQuestAtIndex(Math.min(activeSeriesData.quests.length - 1, activeQuestIndex + 1))}
                          title="Quête suivante de la série"
                        >
                          <ChevronRight size={14} />
                        </button>
                        <button
                          type="button"
                          className={`dofus-btn ${profile.completedQuestIds.includes(currentQuestId) ? 'dofus-btn-emerald' : ''}`}
                          onClick={() => {
                            const wasDone = profile.completedQuestIds.includes(currentQuestId);
                            onToggleQuest(currentQuestId);
                            if (!wasDone && activeQuestIndex < activeSeriesData.quests.length - 1) {
                              selectQuestAtIndex(activeQuestIndex + 1);
                            }
                          }}
                        >
                          {profile.completedQuestIds.includes(currentQuestId) ? (
                            <CheckCircle2 size={13} />
                          ) : (
                            <Circle size={13} />
                          )}
                          {profile.completedQuestIds.includes(currentQuestId) ? 'Terminée' : 'Valider quête'}
                        </button>
                      </div>
                    </div>

                    <QuestStepGuidePanel
                      questId={currentQuestId}
                      profile={profile}
                      curatedQuest={currentQuest?.curatedQuest}
                      mode="full"
                      onToggleStep={onToggleStep}
                      onSetStepsCompleted={onSetStepsCompleted}
                      onToggleQuest={onToggleQuest}
                      onTravel={onTravel}
                      onSelectPrerequisiteQuest={(pid) => {
                        const inIdx = activeSeriesData.quests.findIndex((q) => q.questId === pid);
                        if (inIdx >= 0) selectQuestAtIndex(inIdx);
                        else onOpenLiveQuest(pid);
                      }}
                      hasNextQuestInSeries={activeQuestIndex < activeSeriesData.quests.length - 1}
                      onNextQuestInSeries={() => selectQuestAtIndex(activeQuestIndex + 1)}
                      onOpenExternal={onOpenExternal}
                      onAskAi={onAskAi}
                    />
                  </>
                ) : (
                  <div style={{ padding: 28, textAlign: 'center', fontSize: 12, color: 'var(--kg-text-muted)' }}>
                    Choisis une série de quêtes à gauche pour commencer ton guide pas-à-pas.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          RUBRIQUE 2: DOFUS & PARCOURS (14 Dofus + 5 Parcours optimisés)
          ===================================================================== */}
      {activeSection === 'dofus' && !showLibrary && (
        <DofusRoadmapsView
          profile={profile}
          selectedRoadmapId={selectedRoadmapId}
          onSelectRoadmap={(id) => {
            onSelectCategorySeries(null);
            onSelectRoadmap(id);
            if (id) onChangeGuideFocus({ kind: 'roadmap', roadmapId: id });
          }}
          activeCategorySeries={activeCategorySeries}
          onSelectCategorySeries={(cat) => {
            onSelectRoadmap(null);
            onSelectCategorySeries(cat);
            if (cat) onChangeGuideFocus({ kind: 'category', categoryId: cat.id, categoryName: cat.name });
          }}
          onToggleQuest={onToggleQuest}
          onSetQuestsCompleted={onSetQuestsCompleted}
          onToggleStep={onToggleStep}
          onSetStepsCompleted={onSetStepsCompleted}
          onTogglePin={onTogglePin}
          onTravel={onTravel}
          onOpenLiveQuest={onOpenLiveQuest}
          onFollowInHud={onFollowInHud}
          onAskAi={onAskAi}
          onOpenExternal={onOpenExternal}
        />
      )}

      {/* =====================================================================
          RUBRIQUE 4: BASE COMPLETE DES 1 998 QUÊTES LIVE
          ===================================================================== */}
      {activeSection === 'all-quests' && (
        <AllQuestsView
          profile={profile}
          onToggleQuest={onToggleQuest}
          onTogglePin={onTogglePin}
          onOpenLiveQuest={(qid) => onOpenLiveQuest(qid)}
          onFollowInHud={onFollowInHud}
        />
      )}

      {/* =====================================================================
          RUBRIQUE 5: ACADÉMIE DÉBUTANT 1 → 200
          ===================================================================== */}
      {activeSection === 'beginner' && (<>
        <button type="button" className="gl-back" style={{ alignSelf: 'flex-start', fontSize: 12.5 }} onClick={() => onChangeSection('library')}>← Tous les guides</button>
        <BeginnerGuideView
          profile={profile}
          onTravel={onTravel}
          onOpenRoadmap={(id) => {
            onChangeGuideFocus({ kind: 'roadmap', roadmapId: id });
            onChangeSection('active');
          }}
          onOpenStuffs={onOpenStuffs}
        />
      </>)}

    </div>
  );
};
