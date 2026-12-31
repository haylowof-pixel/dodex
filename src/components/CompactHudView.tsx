import { HudPages, HudScale } from './HudPages';
import { HudMenu } from './HudMenu';
import './Companion.css';
import './Hud.css';
import React, { useEffect, useMemo, useState } from 'react';
import { Award, Lock, Maximize2, Pause, Play, RotateCcw, Search, SlidersHorizontal, Timer, X } from 'lucide-react';
import { CheckCircle2, ChevronDown, ChevronRight, Circle, Loader2 } from './DofusGlyphs';
import { isSfxEnabled, toggleSfx } from '../services/uiSound';
import {
  ActiveGuideFocus,
  CharacterProfile,
  CustomGuide,
  DofusCategory,
  DofusWindowInfo,
  HudSizePreset,
  LiveQuestSummary,
} from '../types/dofus';
import { DOFUS_ROADMAPS } from '../data/roadmaps';
import { PROGRESSION_GUIDES } from '../data/progressionGuides';
import { DUNGEON_BOSSES, findDungeon, searchDungeons } from '../data/dungeons';
import { useDungeonGuide } from '../services/dungeonGuide';
import { DungeonTactics } from './DungeonTactics';
import { DOFUS_UI_ICONS, getOfficialQuestCategoryIcon } from '../data/uiIcons';
import {
  fetchDungeonLiveDetail,
  fetchQuestCategories,
  fetchQuestsByCategory,
  LiveDungeonDetail,
  searchQuests,
} from '../services/dofusdb';
import { buildSeriesQuestsFromRoadmap, sortCategoryQuests } from '../services/questGuideEngine';
import { CoordChip } from './CoordChip';
import { PickerOption } from './DofusPicker';
import { DofusTooltip } from './DofusTooltip';
import { DodexDragonLogo } from './DodexDragonLogo';
import { TreasureHuntView } from './TreasureHuntView';
import { ShoppingListPanel } from './ShoppingListPanel';
import { QuestStepGuidePanel } from './QuestStepGuidePanel';
import { GanymedeLivePlayer } from './GanymedeLiveGuideView';
import { TougliLivePlayer } from './TougliGuideView';
import { fetchGanymedeCatalog, GanymedeGuideSummary } from '../services/ganymede';
import { fetchTougliCatalog, TougliGuideSummary } from '../services/tougli';
import { useShoppingList } from '../services/shoppingList';

const ALL_HUD_GUIDES = [...DOFUS_ROADMAPS, ...PROGRESSION_GUIDES];

/** Taille prévue de chaque format : tout le HUD grandit ou rétrécit avec sa fenêtre. */
const HUD_REF: Record<HudSizePreset, [number, number]> = { micro: [264, 228], compact: [300, 440], comfort: [376, 575] };

function useWindowSize() {
  const [size, setSize] = useState<[number, number]>([window.innerWidth, window.innerHeight]);
  useEffect(() => {
    const update = () => setSize([window.innerWidth, window.innerHeight]);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return size;
}

export type HudSubTab = 'guide' | 'search' | 'hunt' | 'boss' | 'cart';

interface CompactHudViewProps {
  profile: CharacterProfile;
  profiles: CharacterProfile[];
  customGuides: CustomGuide[];
  guideFocus: ActiveGuideFocus;
  initialSubTab?: HudSubTab;
  dofusWindows: DofusWindowInfo[];
  isLocked: boolean;
  windowOpacity: number;
  onChangeOpacity: (val: number) => void;
  onSelectProfile: (id: string) => void;
  onChangeGuideFocus: (focus: ActiveGuideFocus) => void;
  onToggleQuest: (questId: number) => void;
  onSetQuestsCompleted: (questIds: number[], completed: boolean) => void;
  onToggleStep: (stepId: string) => void;
  onSetStepsCompleted: (stepIds: string[], completed: boolean) => void;
  onToggleAchievement: (achId: string) => void;
  onTravel: (x: number, y: number, label?: string) => void;
  onOpenInGuides: (focus: ActiveGuideFocus) => void;
  onOpenExternal: (url: string) => void;
  onAskAi: (prompt: string) => void;
  onExpand: (tool:HudSubTab, boss?:string) => void;
  onToggleLock: () => void;
  onClose: () => void;
}

export const CompactHudView: React.FC<CompactHudViewProps> = ({
  profile,
  customGuides,
  guideFocus,
  initialSubTab,
  dofusWindows,
  isLocked,
  windowOpacity,
  onChangeOpacity,
  onChangeGuideFocus,
  onToggleQuest,
  onSetQuestsCompleted,
  onToggleStep,
  onSetStepsCompleted,
  onToggleAchievement,
  onTravel,
  onOpenInGuides,
  onOpenExternal,
  onAskAi,
  onExpand,
  onToggleLock,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<HudSubTab>(initialSubTab || 'guide');
  const { pendingCount: cartCount } = useShoppingList(profile.id);

  const [sizePreset, setSizePreset] = useState<HudSizePreset>(() => {
    const saved = localStorage.getItem('dodex_hud_size_preset');
    return saved === 'micro' || saved === 'comfort' ? saved : 'compact';
  });
  useEffect(() => {
    window.krosmoAPI?.setHudSizePreset?.(sizePreset);
  }, [sizePreset]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sfxOn, setSfxOn] = useState<boolean>(() => isSfxEnabled());
  useEffect(() => {
    const onSfx = (e: Event) => setSfxOn(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener('dodex:sfx-changed', onSfx);
    return () => window.removeEventListener('dodex:sfx-changed', onSfx);
  }, []);
  const [seriesDrawerOpen, setSeriesDrawerOpen] = useState(false);
  const [bossList, setBossList] = useState(false);

  const [autoChainTravel, setAutoChainTravel] = useState<boolean>(
    () => localStorage.getItem('dodex_hud_autochain') === '1'
  );

  // Mini Farm Session Timer
  const [farmOpen, setFarmOpen] = useState(false);
  const [farmRunning, setFarmRunning] = useState(false);
  const [farmSeconds, setFarmSeconds] = useState(0);
  const [farmFights, setFarmFights] = useState(0);
  const [farmKamas, setFarmKamas] = useState(0);

  // Live DofusDB quest categories & active category series
  const [categories, setCategories] = useState<DofusCategory[]>([]);
  const [gpGuides, setGpGuides] = useState<GanymedeGuideSummary[]>([]);
  const [tougliGuides, setTougliGuides] = useState<TougliGuideSummary[]>([]);
  const [categorySeriesQuests, setCategorySeriesQuests] = useState<LiveQuestSummary[]>([]);
  const [loadingCategorySeries, setLoadingCategorySeries] = useState(false);

  // Live quest search tab
  const [hudQuestQuery, setHudQuestQuery] = useState('');
  const [seriesSource, setSeriesSource] = useState('');
  const [hudQuestResults, setHudQuestResults] = useState<LiveQuestSummary[]>([]);
  const [hudSearching, setHudSearching] = useState(false);

  // Boss & Zaaps
  const [bossId, setBossId] = useState<string>(DUNGEON_BOSSES[0].id);
  const [bossSearch, setBossSearch] = useState('');
  const [liveDungeonDetail, setLiveDungeonDetail] = useState<LiveDungeonDetail | null>(null);

  useEffect(() => {
    localStorage.setItem('dodex_hud_autochain', autoChainTravel ? '1' : '0');
  }, [autoChainTravel]);

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    fetchQuestCategories().then(setCategories).catch(() => {});
    fetchGanymedeCatalog('gp').then(setGpGuides).catch(() => {});
    fetchTougliCatalog().then(setTougliGuides).catch(() => {});
  }, []);

  useEffect(() => {
    if (guideFocus.kind !== 'category') return;
    let mounted = true;
    setLoadingCategorySeries(true);
    fetchQuestsByCategory(guideFocus.categoryId)
      .then((list) => {
        if (mounted) setCategorySeriesQuests(sortCategoryQuests(list));
      })
      .catch(() => {
        if (mounted) setCategorySeriesQuests([]);
      })
      .finally(() => {
        if (mounted) setLoadingCategorySeries(false);
      });
    return () => {
      mounted = false;
    };
  }, [guideFocus.kind === 'category' ? guideFocus.categoryId : 0]);

  useEffect(() => {
    if (!farmRunning) return;
    const t = setInterval(() => setFarmSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [farmRunning]);

  // Apply persisted size preset when entering HUD
  const applySizePreset = (preset: HudSizePreset) => {
    // Le format déjà actif revient à sa taille d'origine.
    if (preset === sizePreset) void window.krosmoAPI?.setHudSizePreset?.(preset, true);
    setSizePreset(preset);
    localStorage.setItem('dodex_hud_size_preset', preset);

    if (preset === 'micro') {
      setFarmOpen(false);
      setSeriesDrawerOpen(false);
    }
  };

  // Boss choisi : caractéristiques et guide, chargés à l'ouverture de l'onglet
  const activeBoss = findDungeon(bossId) || DUNGEON_BOSSES[0];
  const shownBoss = subTab === 'boss' ? activeBoss : undefined;
  const { guide: bossGuide, loading: loadingBossGuide } = useDungeonGuide(shownBoss);
  useEffect(() => {
    if (!shownBoss) return;
    let mounted = true;
    setLiveDungeonDetail(null);
    fetchDungeonLiveDetail(shownBoss)
      .then((d) => {
        if (mounted) setLiveDungeonDetail(d);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [shownBoss?.id]);

  // Live Quest & Series Search
  useEffect(() => {
    if (subTab !== 'search') return;
    if (hudQuestQuery.trim().length < 2) {
      setHudQuestResults([]);
      setHudSearching(false);
      return;
    }
    let valid=true;
    const timer = setTimeout(() => {
      setHudSearching(true);
      searchQuests({ query: hudQuestQuery, categoryId: null, limit: 40 })
        .then((res) => {if(valid)setHudQuestResults(res.quests)})
        .catch(() => {if(valid)setHudQuestResults([])})
        .finally(() => {if(valid)setHudSearching(false)});
    }, 220);
    return () => {valid=false; clearTimeout(timer)};
  }, [hudQuestQuery, subTab]);

  // Resolve Active Series (Roadmap, DofusDB Category Series, or Custom Guide)
  const activeRoadmap = useMemo(() => {
    if (guideFocus.kind === 'roadmap') {
      return ALL_HUD_GUIDES.find((r) => r.id === guideFocus.roadmapId) || ALL_HUD_GUIDES[0];
    }
    return ALL_HUD_GUIDES.find((r) => r.id === profile.activeRoadmapId) || ALL_HUD_GUIDES[0];
  }, [guideFocus, profile.activeRoadmapId]);

  const activeCustomGuide = useMemo(() => {
    if (guideFocus.kind !== 'custom') return null;
    return customGuides.find((g) => g.id === guideFocus.customGuideId) || null;
  }, [guideFocus, customGuides]);

  const seriesMeta = useMemo(() => {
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
      const quests = categorySeriesQuests.map((q) => ({
        questId: q.id,
        name: q.name,
        level: q.levelMin,
        zone: catName,
        curatedQuest: undefined,
      }));
      return {
        pickerValue: `cat:${guideFocus.categoryId}`,
        name: catName,
        iconUrl: getOfficialQuestCategoryIcon(catName),
        accent: 'var(--kg-accent)',
        quests,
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

    const quests = buildSeriesQuestsFromRoadmap(activeRoadmap);
    return {
      pickerValue: `roadmap:${activeRoadmap.id}`,
      name: activeRoadmap.name,
      iconUrl: activeRoadmap.iconUrl,
      accent: 'var(--kg-accent)',
      quests,
    };
  }, [guideFocus, activeRoadmap, activeCustomGuide, categories, categorySeriesQuests, gpGuides, tougliGuides]);

  // Focused Quest index inside the active series
  const activeQuestIndex = useMemo(() => {
    if (seriesMeta.quests.length === 0) return 0;
    const requestedId =
      guideFocus.kind === 'roadmap' || guideFocus.kind === 'category' ? guideFocus.questId : undefined;
    if (requestedId) {
      const exact = seriesMeta.quests.findIndex((q) => q.questId === requestedId);
      if (exact >= 0) return exact;
    }
    const firstPending = seriesMeta.quests.findIndex((q) => !profile.completedQuestIds.includes(q.questId));
    return firstPending >= 0 ? firstPending : 0;
  }, [seriesMeta.quests, guideFocus, profile.completedQuestIds]);

  const currentSeriesQuest = seriesMeta.quests[activeQuestIndex];
  const fallbackDirectQuestId =
    !currentSeriesQuest && (guideFocus.kind === 'roadmap' || guideFocus.kind === 'category')
      ? guideFocus.questId
      : undefined;
  const activeQuestId = currentSeriesQuest?.questId ?? fallbackDirectQuestId;

  const seriesCompletedCount = useMemo(
    () => seriesMeta.quests.filter((q) => profile.completedQuestIds.includes(q.questId)).length,
    [seriesMeta.quests, profile.completedQuestIds]
  );
  const seriesPct = seriesMeta.quests.length
    ? Math.round((seriesCompletedCount / seriesMeta.quests.length) * 100)
    : 0;

  const selectQuestAtIndex = (nextIndex: number) => {
    const q = seriesMeta.quests[nextIndex];
    if (!q) return;
    if (guideFocus.kind === 'category') {
      onChangeGuideFocus({
        kind: 'category',
        categoryId: guideFocus.categoryId,
        categoryName: seriesMeta.name,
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

  // Unified Series Picker Options (Dofus Roadmaps + Progression + Custom Guides + DofusDB Zone Series!)
  const seriesPickerOptions: PickerOption[] = useMemo(() => {
    const opts: PickerOption[] = [
      ...gpGuides.map((g) => ({
        value: `gany:${g.id}`,
        label: g.name,
        subtitle: `Ganymède · Par ${g.user?.name || 'Ganymède'}`,
        iconUrl: g.node_image || DOFUS_UI_ICONS.guidesDofus,
        group: `Guides Ganymède (${gpGuides.length})`,
      })),
      ...tougliGuides.map((g) => ({
        value: `tougli:${g.url}`,
        label: g.title,
        subtitle: `Tougli · ${g.categoryFr} · Niv. ${g.optimalLevel}`,
        iconUrl: g.imageUrl || DOFUS_UI_ICONS.dofusEmeraude,
        group: `Guides Tougli (${tougliGuides.length})`,
      })),
      ...DOFUS_ROADMAPS.map((r) => {
        const qs = r.phases.flatMap((p) => p.quests);
        const done = qs.filter((q) => profile.completedQuestIds.includes(q.dofusdbId)).length;
        return {
          value: `roadmap:${r.id}`,
          label: r.name,
          subtitle: `${done}/${qs.length} quêtes · Niv. ${r.level}`,
          iconUrl: r.iconUrl,
          accentColor: r.bannerAccent,
          group: 'Séries Dofus',
        };
      }),
      ...PROGRESSION_GUIDES.map((r) => {
        const qs = r.phases.flatMap((p) => p.quests);
        const done = qs.filter((q) => profile.completedQuestIds.includes(q.dofusdbId)).length;
        return {
          value: `roadmap:${r.id}`,
          label: r.name,
          subtitle: `${done}/${qs.length} quêtes · Niv. ${r.level}`,
          iconUrl: r.iconUrl,
          accentColor: r.bannerAccent,
          group: 'Parcours & Zones',
        };
      }),
      ...customGuides.map((cg) => ({
        value: `custom:${cg.id}`,
        label: cg.name,
        subtitle: `${cg.steps.length} étapes · Par ${cg.author}`,
        iconUrl: DOFUS_UI_ICONS.questsScroll,
        group: 'Mes Guides Perso',
      })),
      ...categories.map((cat) => ({
        value: `cat:${cat.id}`,
        label: cat.name,
        subtitle: 'Série officielle DofusDB',
        iconUrl: getOfficialQuestCategoryIcon(cat.name),
        group: 'Séries DofusDB par Zone',
      })),
    ];
    return opts;
  }, [profile.completedQuestIds, customGuides, categories, gpGuides, tougliGuides]);

  const handleSelectSeriesPicker = (val: string) => {
    if (val.startsWith('gany:')) {
      const id = Number(val.slice('gany:'.length));
      const found = gpGuides.find((g) => g.id === id);
      onChangeGuideFocus({ kind: 'ganymede', guideId: id, guideName: found?.name });
    } else if (val.startsWith('tougli:')) {
      const slug = val.slice('tougli:'.length);
      const found = tougliGuides.find((g) => g.url === slug);
      onChangeGuideFocus({ kind: 'tougli', slug, title: found?.title });
    } else if (val.startsWith('roadmap:')) {
      onChangeGuideFocus({ kind: 'roadmap', roadmapId: val.slice('roadmap:'.length) });
    } else if (val.startsWith('cat:')) {
      const catId = Number(val.slice('cat:'.length));
      const cat = categories.find((c) => c.id === catId);
      onChangeGuideFocus({
        kind: 'category',
        categoryId: catId,
        categoryName: cat?.name || `Série #${catId}`,
      });
    } else if (val.startsWith('custom:')) {
      onChangeGuideFocus({ kind: 'custom', customGuideId: val.slice('custom:'.length) });
    }
    setSeriesDrawerOpen(false);
    setHudQuestQuery('');
  };

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  };
  const farmHours = Math.max(1 / 60, farmSeconds / 3600);
  const kamasPerHour = farmSeconds >= 10 && farmKamas > 0 ? Math.round(farmKamas / farmHours) : 0;
  const fightsPerHour = farmSeconds >= 10 && farmFights > 0 ? Math.round(farmFights / farmHours) : 0;

  const hudBoss = liveDungeonDetail?.bosses[0];
  const completedAch = profile.completedAchievements || [];
  const normalizeText=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  const sourceOf = (v: string) => v.startsWith('gany:') ? 'gany' : v.startsWith('tougli:') ? 'tougli' : v.startsWith('cat:') ? 'cat' : v.startsWith('custom:') ? 'custom' : 'dodex';
  const localSeries = seriesPickerOptions
    .filter((o) => (!seriesSource || sourceOf(o.value) === seriesSource) && normalizeText(o.label).includes(normalizeText(hudQuestQuery)))
    .sort((a, b) => Number(b.value === seriesMeta.pickerValue) - Number(a.value === seriesMeta.pickerValue));

  const hudTabs = [
              { id: 'guide' as HudSubTab, label: 'Guide', img: DOFUS_UI_ICONS.guidesDofus, fx: 'nav-fx-egg' },
              { id: 'search' as HudSubTab, label: 'Séries', img: DOFUS_UI_ICONS.questsScroll, fx: 'nav-fx-egg' },
              { id: 'hunt' as HudSubTab, label: 'Chasse', img: DOFUS_UI_ICONS.treasureChest, fx: 'nav-fx-chest' },
              { id: 'boss' as HudSubTab, label: 'Boss', img: DOFUS_UI_ICONS.dungeonKey, fx: 'nav-fx-key' },
              { id: 'cart' as HudSubTab, label: 'HDV', img: DOFUS_UI_ICONS.hdvBourse, badge: cartCount, fx: 'nav-fx-coin' },
            ] as { id: HudSubTab; label: string; img: string; badge?: number; fx: string }[];
  const isMicro = sizePreset === 'micro';
  const tool=isMicro?'guide':subTab;
  const fullName={guide:'Guide',search:'Quêtes',cart:'Panier HDV',hunt:'Chasse',boss:'Donjon'}[tool];
  const expandTool=()=>tool==='guide'?onOpenInGuides(guideFocus):
    onExpand(tool,bossId);
  const [winW, winH] = useWindowSize();
  const [refW, refH] = HUD_REF[sizePreset];
  const scale = Math.max(0.68, Math.min(1.7, winW / refW, Math.sqrt(winH / refH)));
  const openSeries = () => {
    if (isMicro) applySizePreset('compact');
    setSeriesDrawerOpen(false);
    setSubTab('search');
  };
  const hero = (kicker: string, title: string, icon: string, side?: React.ReactNode) => (
    <div className="hud-head">
      <button type="button" className="hud-head-name" onClick={openSeries} title={`${kicker} · ${title}\nChanger de guide`}>
        <img src={icon} alt="" />
        <span><small>{kicker}<ChevronDown size={9} /></small><strong>{title}</strong></span>
      </button>
      {side}
    </div>
  );


  return (
    <HudScale.Provider value={scale}>
    <div
      className="hud-game-shell dd-hud" data-size={sizePreset} data-short={winH / scale < 330 ? '' : undefined} data-tiny={isMicro && winH / scale < 205 ? '' : undefined}
      style={{
        zoom: scale,
        ['--kg-ambient-1' as string]: 'var(--kg-accent)',
        ['--hud-accent' as string]: 'var(--kg-accent)',
      }}
    >
      <div className="dodex-grain-overlay" aria-hidden="true" />

      {/* ULTRA-SLIM GAME-INTEGRATED DRAG HEADER */}
      <div className="dofus-titlebar">
        <div className="hud-brand">
          <DodexDragonLogo size={isMicro ? 20 : 23} />
          <DofusTooltip position="bottom" content={dofusWindows.length > 0 ? `Lié à ${dofusWindows[0].MainWindowTitle}` : 'Dofus hors-ligne'}>
            <span className="hud-link-dot" data-on={dofusWindows.length > 0 || undefined} />
          </DofusTooltip>
          {isLocked && <Lock size={11} aria-label="Clic traversant actif" />}
          {farmRunning && !farmOpen && <span className="hud-clock tabular-nums">{formatTimer(farmSeconds)}</span>}
        </div>
        <div className="hud-actions no-drag">
          <button type="button" aria-pressed={menuOpen} onClick={() => setMenuOpen((v) => !v)} title="Taille, opacité et réglages"><SlidersHorizontal size={13} /></button>
          <button type="button" onClick={expandTool} title={fullName + ' · Ouvrir en grand'}><Maximize2 size={12} /></button>
          <button type="button" className="close" onClick={onClose} title="Fermer"><X size={13} /></button>
        </div>
      </div>

      {/* SLIM OFFICIAL-ICON NAVIGATION RAIL (Hidden in Micro GPS mode for max screen space!) */}
      {!isMicro && (
        <div className="hud-tab-strip" role="group" aria-label="Outils du compagnon">
          {hudTabs.map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {setSubTab(t.id);setMenuOpen(false)}}
                onKeyDown={e=>{
                  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
                  e.preventDefault();
                  const tabs=Array.from(e.currentTarget.parentElement!.querySelectorAll('button'));
                  const next=tabs[(tabs.indexOf(e.currentTarget)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length];
                  next.click();next.focus();
                }}
                aria-pressed={active} className={`hud-tab-btn ${active ? 'active' : ''}`}
                title={t.label}
              >
                <img
                  src={t.img}
                  alt=""
                  className={t.fx}
                  style={{ width: 17, height: 17, objectFit: 'contain', opacity: active ? 1 : 0.82 }}
                />
                <span className="hud-tab-label">{t.label}</span>
                {t.badge && t.badge > 0 ? (
                  <span
                    className="tabular-nums"
                    style={{
                      position: 'absolute',
                      top: 1,
                      right: 2,
                      fontSize: 7.5,
                      fontWeight: 800,
                      padding: '0 3px',
                      borderRadius: 99,
                      background: 'var(--kg-accent)',
                      color: 'var(--kg-on-accent, #08080c)',
                      lineHeight: 1.3,
                    }}
                  >
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      <div className="dd-hud-body" data-tool={menuOpen ? 'menu' : tool} key={menuOpen ? 'menu' : tool}>
        {menuOpen ? (
          <HudPages>
            <HudMenu
              size={sizePreset} onSize={applySizePreset}
              opacity={windowOpacity} onOpacity={onChangeOpacity}
              auto={autoChainTravel} onAuto={() => setAutoChainTravel((v) => !v)}
              sound={sfxOn} onSound={() => setSfxOn(toggleSfx())}
              timer={farmOpen} onTimer={() => setFarmOpen((v) => !v)}
              locked={isLocked} onLock={onToggleLock}
            />
          </HudPages>
        ) : <>
        {/* =============================================================
            TAB 1: ACTIVE GUIDE & SERIES WALKTHROUGH (OR MICRO GPS MODE)
            ============================================================= */}
        {tool === 'guide' && (
          <div className="dd-guide-layout">
            {guideFocus.kind === 'ganymede' ? (
              <>
                {hero('Ganymède', seriesMeta.name, seriesMeta.iconUrl)}
                <GanymedeLivePlayer
                  guideId={guideFocus.guideId}
                  onSetQuestsCompleted={onSetQuestsCompleted}
                  profile={profile}
                  mode={isMicro ? 'micro' : 'hud'}
                  autoChainTravel={autoChainTravel}
                  onChangeGuideFocus={onChangeGuideFocus}
                  onTravel={onTravel}
                  onOpenExternal={onOpenExternal}
                  onBrowseCatalog={openSeries}
                />
              </>
            ) : guideFocus.kind === 'tougli' ? (
              <>
                {hero('Tougli', seriesMeta.name, seriesMeta.iconUrl)}
                <TougliLivePlayer
                  slug={guideFocus.slug}
                  requestedQuestId={guideFocus.questId}
                  profile={profile}
                  mode={isMicro ? 'micro' : 'hud'}
                  autoChainTravel={autoChainTravel}
                  onChangeGuideFocus={onChangeGuideFocus}
                  onToggleQuest={onToggleQuest}
                  onToggleAchievement={onToggleAchievement}
                  onToggleStep={onToggleStep}
                  onSetStepsCompleted={onSetStepsCompleted}
                  onTravel={onTravel}
                  onOpenExternal={onOpenExternal}
                  onAskAi={onAskAi}
                  onBrowseCatalog={openSeries}
                />
              </>
            ) : guideFocus.kind === 'custom' && activeCustomGuide ? (
              <>
                {hero('Mon guide', activeCustomGuide.name, DOFUS_UI_ICONS.questsScroll)}
                <HudPages resetKey={activeCustomGuide.id}>
                  <div className="hud-list">
                    {activeCustomGuide.steps.map((st, idx) => {
                      const done = profile.completedStepIds.includes(st.id);
                      return (
                        <div key={st.id} className="hud-line" data-done={done || undefined}>
                          <button
                            type="button"
                            onClick={() => {
                              onToggleStep(st.id);
                              if (!done && autoChainTravel) {
                                const nextCoord = activeCustomGuide.steps[idx + 1]?.coords?.[0];
                                if (nextCoord) onTravel(nextCoord.x, nextCoord.y, activeCustomGuide.steps[idx + 1].title);
                              }
                            }}
                          >
                            {done ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                            <span>{idx + 1}. {st.description}</span>
                          </button>
                          {st.coords?.[0] && <CoordChip x={st.coords[0].x} y={st.coords[0].y} onTravel={onTravel} compact />}
                        </div>
                      );
                    })}
                  </div>
                </HudPages>
              </>
            ) : (
              <>
                {hero(
                  seriesMeta.name,
                  loadingCategorySeries ? 'Chargement de la série…' : currentSeriesQuest?.name || 'Quête active',
                  seriesMeta.iconUrl,
                  seriesMeta.quests.length > 1 && (
                    <button type="button" className="hud-head-count tabular-nums" aria-expanded={seriesDrawerOpen}
                      title={`${seriesCompletedCount} quête(s) terminée(s) · ${seriesPct}%\nVoir toutes les quêtes`}
                      onClick={() => setSeriesDrawerOpen((v) => !v)}>
                      {activeQuestIndex + 1}/{seriesMeta.quests.length}<ChevronDown size={11} />
                    </button>
                  )
                )}
                {seriesDrawerOpen && seriesMeta.quests.length > 0 ? (
                  <HudPages resetKey="quetes">
                    <div className="hud-list">
                      {seriesMeta.quests.map((q, idx) => {
                        const done = profile.completedQuestIds.includes(q.questId);
                        return (
                          <div key={q.questId} className="hud-line" data-done={done || undefined} aria-current={idx === activeQuestIndex ? 'step' : undefined}>
                            <button type="button" className="hud-line-check" onClick={() => onToggleQuest(q.questId)}
                              title={done ? 'Décocher la quête' : 'Valider toute la quête'}>
                              {done ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                            </button>
                            <button type="button" onClick={() => { selectQuestAtIndex(idx); setSeriesDrawerOpen(false); }}>
                              <span>{q.name}</span>
                            </button>
                            <small>{q.level}</small>
                          </div>
                        );
                      })}
                    </div>
                  </HudPages>
                ) : activeQuestId ? (
                  <QuestStepGuidePanel
                    questId={activeQuestId}
                    profile={profile}
                    curatedQuest={currentSeriesQuest?.curatedQuest}
                    mode={isMicro ? 'micro' : 'hud'}
                    autoChainTravel={autoChainTravel}
                    onToggleStep={onToggleStep}
                    onSetStepsCompleted={onSetStepsCompleted}
                    onToggleQuest={onToggleQuest}
                    onTravel={onTravel}
                    onSelectPrerequisiteQuest={(prereqId) => {
                      const inSeriesIdx = seriesMeta.quests.findIndex((q) => q.questId === prereqId);
                      if (inSeriesIdx >= 0) {
                        selectQuestAtIndex(inSeriesIdx);
                      } else {
                        onChangeGuideFocus({
                          kind: 'category',
                          categoryId: guideFocus.kind === 'category' ? guideFocus.categoryId : 4,
                          categoryName: 'Prérequis',
                          questId: prereqId,
                        });
                      }
                    }}
                    hasNextQuestInSeries={activeQuestIndex < seriesMeta.quests.length - 1}
                    onNextQuestInSeries={() => selectQuestAtIndex(activeQuestIndex + 1)}
                    onOpenExternal={onOpenExternal}
                    onAskAi={onAskAi}
                  />
                ) : (
                  <div className="hud-empty">Aucune quête dans cette série.</div>
                )}
              </>
            )}
          </div>
        )}

        {/* =============================================================
            TAB 2: BROWSE ALL 1,998 QUESTS & OFFICIAL SERIES → FOLLOW IN HUD
            ============================================================= */}
        {tool === 'search' && (
          <>
            <label className="hud-search">
              <Search size={12} />
              <input type="text" placeholder="Guide ou quête…" value={hudQuestQuery} onChange={(e) => setHudQuestQuery(e.target.value)} />
              {hudQuestQuery && <button type="button" aria-label="Effacer" onClick={() => setHudQuestQuery('')}><X size={11} /></button>}
            </label>
            <div className="hud-chips" role="group" aria-label="Type de guide">
              {([['', 'Tous'], ['gany', 'Ganymède'], ['tougli', 'Tougli'], ['dodex', 'Dofus'], ['cat', 'Zones']] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={seriesSource === id} onClick={() => setSeriesSource(id)}>{label}</button>
              ))}
            </div>
            <HudPages resetKey={hudQuestQuery + seriesSource}>
              <div className="hud-list">
                {localSeries.map((o) => (
                  <button type="button" className="hud-pick" key={o.value}
                    aria-current={seriesMeta.pickerValue === o.value ? 'true' : undefined}
                    onClick={() => { handleSelectSeriesPicker(o.value); setSubTab('guide'); }}>
                    <img src={o.iconUrl} alt="" /><span>{o.label}</span>
                    {seriesMeta.pickerValue === o.value ? <b>En cours</b> : <ChevronRight size={12} />}
                  </button>
                ))}
                {hudQuestQuery.trim().length > 1 && <>
                  <div className="dd-caption">Quêtes</div>
                  {hudSearching && <div className="hud-empty"><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> Recherche…</div>}
                  {!hudSearching && !hudQuestResults.length && <div className="hud-empty">Aucune quête trouvée.</div>}
                  {!hudSearching && hudQuestResults.map((q) => {
                    const catName = categories.find((c) => c.id === q.categoryId)?.name || 'Quêtes';
                    return (
                      <button key={q.id} type="button" className="hud-pick" data-done={profile.completedQuestIds.includes(q.id) || undefined}
                        onClick={() => {
                          onChangeGuideFocus({ kind: 'category', categoryId: q.categoryId, categoryName: catName, questId: q.id });
                          setHudQuestQuery('');
                          setSubTab('guide');
                        }}>
                        <img src={q.isDungeonQuest ? DOFUS_UI_ICONS.dungeonKey : getOfficialQuestCategoryIcon(catName)} alt="" />
                        <span>{q.name}</span><small>{q.levelMin}</small>
                      </button>
                    );
                  })}
                </>}
              </div>
            </HudPages>
          </>
        )}

        {/* TAB 3: CHASSE AU TRÉSOR */}
        {tool === 'hunt' && <HudPages><TreasureHuntView compact onTravel={onTravel} /></HudPages>}

        {/* TAB 4: PANIER HDV */}
        {tool === 'cart' && <HudPages><ShoppingListPanel profileId={profile.id} compact onTravel={onTravel} /></HudPages>}

        {/* TAB 5: BOSS & DÉLOCKS */}
        {tool === 'boss' && (
          <>
            <label className="hud-search">
              <Search size={12} />
              <input type="text" placeholder="Boss ou donjon…" value={bossSearch}
                onFocus={() => setBossList(true)}
                onChange={(e) => { setBossSearch(e.target.value); setBossList(true); }} />
              {bossList && <button type="button" aria-label="Revenir au boss" onClick={() => { setBossSearch(''); setBossList(false); }}><X size={11} /></button>}
            </label>
            {bossList ? (
              <HudPages resetKey={bossSearch}>
                <div className="hud-list">
                  {(bossSearch.trim() ? searchDungeons(bossSearch) : DUNGEON_BOSSES).map((d) => (
                    <button key={d.id} type="button" className="hud-pick" aria-current={d.id === activeBoss.id ? 'true' : undefined}
                      onClick={() => { setBossId(d.id); setBossSearch(''); setBossList(false); }}>
                      <img src={d.imgUrl || DOFUS_UI_ICONS.dungeonKey} alt="" />
                      <span>{d.name}<i>{d.dungeonName}</i></span><small>{d.level}</small>
                    </button>
                  ))}
                </div>
              </HudPages>
            ) : (
            <HudPages resetKey={activeBoss.id}>
            <div className="hud-boss">
                <div className="dofus-panel" style={{ padding: 7, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 7 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <img
                      src={activeBoss.imgUrl}
                      alt={activeBoss.name}
                      style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(0,0,0,0.45)', objectFit: 'contain', flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {activeBoss.name}
                      </div>
                      <div style={{ fontSize: 9.5, color: 'var(--kg-text-muted)' }}>{activeBoss.zone}</div>
                    </div>
                  </div>
                  {activeBoss.entrance
                    ? <CoordChip x={activeBoss.entrance.x} y={activeBoss.entrance.y} label={activeBoss.entrance.label} onTravel={onTravel} compact />
                    : <span className="dofus-badge" style={{ fontSize: 9 }}>Zone à part</span>}
                </div>

                {hudBoss && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4 }}>
                      <div style={{ padding: '4px 6px', borderRadius: 6, background: 'rgba(0,0,0,0.36)', textAlign: 'center', fontSize: 10 }}>
                        <div style={{ color: '#f87171', fontWeight: 700 }}>PV</div>
                        <div style={{ color: '#fff', fontWeight: 800 }}>{hudBoss.hp ? hudBoss.hp[1].toLocaleString('fr-FR') : '?'}</div>
                      </div>
                      <div style={{ padding: '4px 6px', borderRadius: 6, background: 'rgba(0,0,0,0.36)', textAlign: 'center', fontSize: 10 }}>
                        <div style={{ color: '#60a5fa', fontWeight: 700 }}>PA / PM</div>
                        <div style={{ color: '#fff', fontWeight: 800 }}>{hudBoss.ap} / {hudBoss.mp}</div>
                      </div>
                      <div style={{ padding: '4px 6px', borderRadius: 6, background: 'rgba(0,0,0,0.36)', textAlign: 'center', fontSize: 10 }}>
                        <div style={{ color: '#fbbf24', fontWeight: 700 }}>Esq. PM</div>
                        <div style={{ color: '#fff', fontWeight: 800 }}>{hudBoss.mpDodge}</div>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 3 }}>
                      {[
                        { k: 'N', v: hudBoss.resNeutral, c: '#94a3b8' },
                        { k: 'T', v: hudBoss.resEarth, c: '#d97706' },
                        { k: 'F', v: hudBoss.resFire, c: '#ef4444' },
                        { k: 'E', v: hudBoss.resWater, c: '#38bdf8' },
                        { k: 'A', v: hudBoss.resAir, c: '#22c55e' },
                      ].map((r) => (
                        <div
                          key={r.k}
                          style={{
                            padding: '4px 2px',
                            borderRadius: 6,
                            textAlign: 'center',
                            background: r.v < 0 ? 'rgba(34,197,94,0.16)' : 'rgba(0,0,0,0.4)',
                            border: r.v < 0 ? '1px solid rgba(34,197,94,0.45)' : '1px solid rgba(255,255,255,0.06)',
                          }}
                        >
                          <div style={{ fontSize: 8.5, color: r.c, fontWeight: 700 }}>{r.k}</div>
                          <div style={{ fontSize: 10, fontWeight: 800, color: r.v < 0 ? '#86efac' : '#fff' }}>{r.v}%</div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                <DungeonTactics compact boss={activeBoss} guide={bossGuide} loading={loadingBossGuide} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, fontWeight: 700, color: 'var(--kg-text-muted)' }}>
                    <Award size={11} style={{ color: 'var(--kg-accent)' }} /> Succès · {activeBoss.achievements.filter(a=>completedAch.includes(a.id)).length}/{activeBoss.achievements.length}
                  </div>
                  {activeBoss.achievements.map((ach) => {
                    const done = completedAch.includes(ach.id);
                    return (
                      <button type="button" className="dd-card dd-ach" aria-pressed={done}
                        key={ach.id}
                        onClick={() => onToggleAchievement(ach.id)}
                        style={{
                          padding: '5px 7px',
                          borderRadius: 7,
                          cursor: 'pointer',
                          background: 'rgba(0,0,0,0.34)',
                          border: done ? '1px solid var(--kg-secondary)' : '1px solid rgba(255,255,255,0.06)',
                          fontSize: 10,
                        }}
                      >
                        <span style={{ fontWeight: 700, color: done ? 'var(--kg-secondary)' : '#fff' }}>
                          {done ? '✓ ' : '○ '}{ach.name} ({ach.points} pts)
                        </span>
                        <span style={{ fontSize: 9.5, color: 'var(--kg-text-muted)', marginTop: 1 }}>{ach.tip}</span>
                      </button>
                    );
                  })}
                </div>
            </div>
            </HudPages>
            )}
          </>
        )}
        </>}
      </div>

      {/* COLLAPSIBLE FARM SESSION TRACKER */}
      {!isMicro && farmOpen && !menuOpen && (
        <div
          className="anim-fade-up"
          style={{
            padding: '7px 9px',
            borderTop: '1px solid rgba(255,255,255,0.065)',
            background: 'var(--kg-bg-panel)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Timer size={12} style={{ color: 'var(--kg-accent)' }} />
              <span className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 800, color: '#fff' }}>
                {formatTimer(farmSeconds)}
              </span>
              {kamasPerHour > 0 && (
                <span className="tabular-nums" style={{ fontSize: 9.5, fontWeight: 700, color: '#fbbf24' }}>
                  {(kamasPerHour / 1000).toFixed(0)}k/h
                </span>
              )}
              {fightsPerHour > 0 && (
                <span className="tabular-nums" style={{ fontSize: 9.5, color: '#6ee7b7' }}>
                  {fightsPerHour} cbt/h
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className={`dofus-btn ${farmRunning ? '' : 'dofus-btn-primary'}`}
                style={{ padding: '2px 7px', fontSize: 10 }}
                onClick={() => setFarmRunning((r) => !r)}
              >
                {farmRunning ? <Pause size={10} /> : <Play size={10} />}
                {farmRunning ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                className="dofus-btn"
                style={{ padding: '2px 6px', fontSize: 10 }}
                onClick={() => {
                  setFarmRunning(false);
                  setFarmSeconds(0);
                  setFarmFights(0);
                  setFarmKamas(0);
                }}
              >
                <RotateCcw size={10} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="dofus-btn"
              style={{ padding: '3px 7px', fontSize: 10, whiteSpace: 'nowrap' }}
              onClick={() => {
                if (!farmRunning) setFarmRunning(true);
                setFarmFights((c) => c + 1);
              }}
            >
              +1 Cbt ({farmFights})
            </button>
            <input
              type="number"
              min={0}
              step={10000}
              placeholder="Kamas gagnés"
              className="dofus-input tabular-nums"
              style={{ flex: 1, padding: '3px 7px', fontSize: 10 }}
              value={farmKamas || ''}
              onChange={(e) => setFarmKamas(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
        </div>
      )}
    </div>
    </HudScale.Provider>
  );
};
