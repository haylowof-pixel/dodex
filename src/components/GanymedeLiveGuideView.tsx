import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, Search, Zap } from 'lucide-react';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, Loader2, Navigation, PanelRight, ShoppingBag } from './DofusGlyphs';
import { ActiveGuideFocus, CharacterProfile } from '../types/dofus';
import {
  fetchGanymedeGuide,
  GanymedeGuideDetail,
  GanymedeGuideProgressEntry,
  ganymedeProgressKey,
  ganymedeWebUrl,
  getGanymedeGuideProgress,
  saveGanymedeGuideProgress,
  summarizeGanymedeStep,
} from '../services/ganymede';
import { findNearestZaap } from '../data/zaaps';
import { DOFUS_UI_ICONS } from '../data/uiIcons';
import { addItemsToShoppingList } from '../services/shoppingList';
import { ganymedePosition, ganymedeQuestIds, questsEndedBy } from '../utils/ganymedeGuide';
import { markClipboardSelfWrite } from '../hooks/useSmartClipboard';
import { CoordChip } from './CoordChip';
import { HudPages } from './HudPages';
import { GanymedeRichContent } from './GanymedeRichContent';
import { HintBubbleOverlay } from './HintBubbleOverlay';
import './GanymedeGuide.css';

interface GanymedeLivePlayerProps {
  guideId: number;
  profile: CharacterProfile;
  mode: 'full' | 'hud' | 'micro';
  autoChainTravel?: boolean;
  onChangeGuideFocus: (focus: ActiveGuideFocus) => void;
  onTravel: (x: number, y: number, label?: string) => void;
  onOpenLiveQuest?: (questId: number) => void;
  onSetQuestsCompleted?: (questIds: number[], completed: boolean) => void;
  onFollowInHud?: (focus: ActiveGuideFocus) => void;
  onOpenExternal?: (url: string) => void;
  onBrowseCatalog?: () => void;
}

export const GanymedeLivePlayer: React.FC<GanymedeLivePlayerProps> = ({
  guideId,
  profile,
  mode,
  autoChainTravel = false,
  onChangeGuideFocus,
  onTravel,
  onOpenLiveQuest,
  onSetQuestsCompleted,
  onFollowInHud,
  onOpenExternal,
  onBrowseCatalog,
}) => {
  const [guide, setGuide] = useState<GanymedeGuideDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [stepSearch, setStepSearch] = useState('');
  const [stepInput, setStepInput] = useState('');
  const [historyStack, setHistoryStack] = useState<Array<{ guideId: number; guideName: string; stepIndex: number }>>([]);
  const [fullAutoChain, setFullAutoChain] = useState(() => localStorage.getItem('dodex_hud_autochain') === '1');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lightboxImg, setLightboxImg] = useState<{ url: string; alt?: string } | null>(null);

  const [progress, setProgress] = useState<GanymedeGuideProgressEntry>(() =>
    getGanymedeGuideProgress(profile.id, guideId)
  );

  const effectiveAutoChain = mode === 'full' ? fullAutoChain : autoChainTravel;

  // Sync progress across windows (Main <-> HUD)
  useEffect(() => {
    setProgress(getGanymedeGuideProgress(profile.id, guideId));
    const sync = () => setProgress(getGanymedeGuideProgress(profile.id, guideId));
    const onStorage = (e: StorageEvent) => {
      if (e.key === ganymedeProgressKey(profile.id)) sync();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('dodex:gany-progress', sync);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('dodex:gany-progress', sync);
    };
  }, [profile.id, guideId]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    fetchGanymedeGuide(guideId)
      .then((detail) => {
        if (!alive) return;
        setGuide(detail);
      })
      .catch(() => {
        if (alive) {
          setGuide(null);
          setError('Impossible de charger ce guide Ganymède.');
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [guideId, attempt]);

  const totalSteps = guide?.steps.length || 0;
  const safeIdx = totalSteps > 0 ? Math.min(Math.max(0, progress.currentStepIndex), totalSteps - 1) : 0;
  const activeStep = guide?.steps[safeIdx] || null;
  const doneSet = useMemo(() => new Set(progress.doneStepIds), [progress.doneStepIds]);
  const isStepDone = activeStep ? doneSet.has(activeStep.id) : false;
  // Une étape retirée du guide depuis ne compte plus : sinon la barre peut dépasser 100 %.
  const doneCount = useMemo(() => guide?.steps.filter((s) => doneSet.has(s.id)).length || 0, [guide, doneSet]);
  const pct = totalSteps > 0 ? Math.round((doneCount / totalSteps) * 100) : 0;
  const questIds = useMemo(() => ganymedeQuestIds(guide?.steps || []), [guide]);

  useEffect(() => {
    setStepInput(String(safeIdx + 1));
  }, [safeIdx]);

  const flashNote = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2000);
  }, []);

  const goToStep = useCallback(
    (nextIdx: number, triggerAutoTravel = false) => {
      if (!guide || guide.steps.length === 0) return;
      const clamped = Math.min(Math.max(0, nextIdx), guide.steps.length - 1);
      const updated = saveGanymedeGuideProgress(profile.id, guideId, (prev) => ({
        ...prev,
        currentStepIndex: clamped,
      }));
      setProgress(updated);
      if (triggerAutoTravel) {
        const target = ganymedePosition(guide.steps[clamped]);
        if (target) onTravel(target.x, target.y, target.world);
      }
    },
    [guide, guideId, profile.id, onTravel]
  );

  const toggleStepAndAdvance = useCallback(
    (advance: boolean) => {
      if (!guide || !activeStep) return;
      const alreadyDone = doneSet.has(activeStep.id);
      const nextIdx = advance && !alreadyDone && safeIdx < guide.steps.length - 1 ? safeIdx + 1 : safeIdx;
      const updated = saveGanymedeGuideProgress(profile.id, guideId, (prev) => {
        const exists = prev.doneStepIds.includes(activeStep.id);
        return {
          ...prev,
          currentStepIndex: nextIdx,
          doneStepIds: exists
            ? prev.doneStepIds.filter((id) => id !== activeStep.id)
            : [...prev.doneStepIds, activeStep.id],
        };
      });
      setProgress(updated);
      // La quête terminée par l'étape suit la case ; décocher l'étape la rouvre,
      // sauf si une autre étape validée la termine aussi.
      let ended = questsEndedBy(activeStep, questIds);
      if (alreadyDone && ended.length > 0) {
        const still = new Set(
          guide.steps
            .filter((s) => s.id !== activeStep.id && doneSet.has(s.id))
            .flatMap((s) => questsEndedBy(s, questIds))
        );
        ended = ended.filter((id) => !still.has(id));
      }
      if (ended.length > 0) onSetQuestsCompleted?.(ended, !alreadyDone);
      if (advance && !alreadyDone && nextIdx !== safeIdx && effectiveAutoChain) {
        const next = ganymedePosition(guide.steps[nextIdx]);
        if (next) onTravel(next.x, next.y, next.world);
      }
    },
    [guide, activeStep, doneSet, questIds, safeIdx, profile.id, guideId, effectiveAutoChain, onTravel, onSetQuestsCompleted]
  );

  const handleToggleTask = useCallback(
    (taskKey: string) => {
      const updated = saveGanymedeGuideProgress(profile.id, guideId, (prev) => {
        const exists = prev.checkedTasks.includes(taskKey);
        return {
          ...prev,
          checkedTasks: exists
            ? prev.checkedTasks.filter((k) => k !== taskKey)
            : [...prev.checkedTasks, taskKey],
        };
      });
      setProgress(updated);
    },
    [profile.id, guideId]
  );

  const handleJumpGuideStep = useCallback(
    (targetGuideId: number, stepNumber: number, targetGuideName?: string, label?: string) => {
      const targetIdx = Math.max(0, stepNumber - 1);
      if (!targetGuideId || targetGuideId === guideId) {
        goToStep(targetIdx, false);
        return;
      }
      if (guide) {
        setHistoryStack((prev) => [
          ...prev.slice(-8),
          { guideId: guide.id, guideName: guide.name, stepIndex: safeIdx },
        ]);
      }
      // L'étape visée s'écrit dans la progression, une seule fois : rangée avec le guide affiché,
      // elle ramenait à ce saut à chaque redémarrage. Un lien vers « le guide », sans étape citée,
      // reprend là où on s'était arrêté.
      if (targetIdx > 0 || /[ée]tape/i.test(label || '')) {
        saveGanymedeGuideProgress(profile.id, targetGuideId, (prev) => ({ ...prev, currentStepIndex: targetIdx }));
      }
      onChangeGuideFocus({
        kind: 'ganymede',
        guideId: targetGuideId,
        guideName: targetGuideName || `Guide #${targetGuideId}`,
      });
    },
    [profile.id, guide, guideId, safeIdx, goToStep, onChangeGuideFocus]
  );

  const handlePopHistory = () => {
    const last = historyStack[historyStack.length - 1];
    if (!last) return;
    setHistoryStack((prev) => prev.slice(0, -1));
    saveGanymedeGuideProgress(profile.id, last.guideId, (prev) => ({ ...prev, currentStepIndex: last.stepIndex }));
    onChangeGuideFocus({ kind: 'ganymede', guideId: last.guideId, guideName: last.guideName });
  };

  const handleClickItemTag = useCallback(
    (name: string, dofusdbId?: number, iconUrl?: string) => {
      addItemsToShoppingList(
        profile.id,
        [{ itemId: dofusdbId, name, qty: 1, iconUrl }],
        guide ? `Ganymède : ${guide.name}` : 'Guide Ganymède'
      );
      markClipboardSelfWrite(name);
      window.krosmoAPI?.copyText(name);
      flashNote(`+ Panier HDV & copié : ${name}`);
    },
    [profile.id, guide, flashNote]
  );

  const handleCopy = useCallback(
    (text: string) => {
      markClipboardSelfWrite(text);
      window.krosmoAPI?.copyText(text);
      flashNote(`Copié : ${text}`);
    },
    [flashNote]
  );

  // Global HUD shortcuts (Alt+← / Alt+→ / Alt+V / Alt+T)
  const shortcutRef = useRef<(action: 'prev' | 'next' | 'validate' | 'copy' | 'hint') => void>();
  shortcutRef.current = (action) => {
    if (loading || !guide || !activeStep) return;
    if (action === 'prev') goToStep(safeIdx - 1, false);
    else if (action === 'next') goToStep(safeIdx + 1, false);
    else if (action === 'validate') toggleStepAndAdvance(true);
    else if (action === 'copy') {
      const here = ganymedePosition(activeStep);
      if (here) handleCopy(`/travel ${here.x} ${here.y}`);
      else flashNote('Pas de position pour cette étape');
    }
  };
  useEffect(() => {
    if (mode === 'full') return;
    return window.krosmoAPI?.onHudShortcut?.((a) => shortcutRef.current?.(a));
  }, [mode]);

  // Keyboard navigation in Full mode
  useEffect(() => {
    if (mode !== 'full') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft' && safeIdx > 0) {
        e.preventDefault();
        goToStep(safeIdx - 1, false);
      } else if (e.key === 'ArrowRight' && safeIdx < totalSteps - 1) {
        e.preventDefault();
        goToStep(safeIdx + 1, false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, safeIdx, totalSteps, goToStep]);

  const position = useMemo(() => ganymedePosition(activeStep), [activeStep]);
  const nearestZaapInfo = useMemo(
    () => (position?.mainWorld ? findNearestZaap(position.x, position.y) : null),
    [position]
  );

  const filteredSteps = useMemo(() => {
    if (!guide) return [];
    const q = stepSearch.trim().toLowerCase();
    return guide.steps
      .map((st, idx) => ({ st, idx, summary: summarizeGanymedeStep(st, idx) }))
      .filter(({ st, idx, summary }) => {
        if (!q) return true;
        return (
          String(idx + 1) === q ||
          summary.toLowerCase().includes(q) ||
          `[${st.pos_x},${st.pos_y}]`.includes(q)
        );
      });
  }, [guide, stepSearch]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 32, color: 'var(--kg-text-muted)', fontSize: 12 }}>
        <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> Chargement du guide Ganymède…
      </div>
    );
  }

  if (error || !guide || !activeStep) {
    return (
      <div className="dofus-panel" style={{ padding: 18, textAlign: 'center', fontSize: 12, color: '#fca5a5' }}>
        {error || 'Guide introuvable.'}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
          <button type="button" className="dofus-btn" onClick={() => setAttempt((n) => n + 1)}>
            Réessayer
          </button>
          {historyStack.length > 0 && (
            <button type="button" className="dofus-btn" onClick={handlePopHistory}>
              <ArrowLeft size={12} /> Retour : {historyStack[historyStack.length - 1].guideName}
            </button>
          )}
          {onBrowseCatalog && (
            <button type="button" className="dofus-btn" onClick={onBrowseCatalog}>
              Tous les guides
            </button>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // HUD / MICRO MODE (Ultra-clean native Ganymède Overlay!)
  // =========================================================================
  if (mode === 'hud' || mode === 'micro') {
    return (
      <div className="hud-step">
        {historyStack.length > 0 && (
          <button type="button" className="hud-back" onClick={handlePopHistory}>
            <ArrowLeft size={11} /> {historyStack[historyStack.length - 1].guideName}
          </button>
        )}

        <div className="hud-step-top">
          <span className="tabular-nums">Étape {safeIdx + 1}<i>/{totalSteps}</i></span>
          {nearestZaapInfo && nearestZaapInfo.distance > 0 && (
            <button
              type="button"
              title={`Zaap ${nearestZaapInfo.zaap.name} [${nearestZaapInfo.zaap.x},${nearestZaapInfo.zaap.y}] (${nearestZaapInfo.distance} maps)`}
              onClick={() => onTravel(nearestZaapInfo.zaap.x, nearestZaapInfo.zaap.y, `Zaap ${nearestZaapInfo.zaap.name}`)}
            >
              <img src={DOFUS_UI_ICONS.zaapPortal} alt="" />{nearestZaapInfo.zaap.name}
            </button>
          )}
          {position && <CoordChip x={position.x} y={position.y} onTravel={onTravel} showZaap={position.mainWorld} compact />}
        </div>

        <div className="xs-track"><i style={{ width: `${((safeIdx + 1) / totalSteps) * 100}%` }} /></div>

        <HudPages resetKey={activeStep.id} className="hud-step-text">
          <GanymedeRichContent
            html={activeStep.web_text}
            stepId={activeStep.id}
            checkedTasks={progress.checkedTasks}
            compact
            onToggleTask={handleToggleTask}
            onTravel={onTravel}
            onJumpGuideStep={handleJumpGuideStep}
            questIds={questIds}
            onCopy={handleCopy}
            onOpenQuest={onOpenLiveQuest}
            onClickItemTag={handleClickItemTag}
            onOpenImage={(url, alt) => setLightboxImg({ url, alt })}
          />
        </HudPages>

        {toastMsg && (
          <div style={{ fontSize: 10, color: '#6ee7b7', fontWeight: 700, textAlign: 'center' }}>{toastMsg}</div>
        )}

        <div className="xs-actions">
          <button type="button" disabled={safeIdx <= 0} onClick={() => goToStep(safeIdx - 1, false)} title="Étape précédente (Alt+←)"><ChevronLeft size={16} /></button>
          <button type="button" className="xs-confirm" aria-pressed={isStepDone} onClick={() => toggleStepAndAdvance(true)} title="Valider & passer à l'étape suivante (Alt+V)">
            <Check size={14} />{isStepDone ? 'Décocher' : safeIdx < totalSteps - 1 ? 'Valider' : 'Terminer le guide'}
          </button>
          <button type="button" disabled={safeIdx >= totalSteps - 1} onClick={() => goToStep(safeIdx + 1, false)} title="Étape suivante (Alt+→)"><ChevronRight size={16} /></button>
        </div>

        {lightboxImg && (
          <HintBubbleOverlay
            images={[lightboxImg]}
            initialIndex={0}
            title={guide.name}
            coords={position ? [{ x: position.x, y: position.y }] : []}
            onTravel={onTravel}
            onClose={() => setLightboxImg(null)}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // FULL MODE (2-Column Ganymède Cockpit inside Guides & Quêtes)
  // =========================================================================
  return (
    <div className="guides-cockpit-grid anim-fade-up">
      {/* LEFT: STEP INDEX & SEARCH */}
      <div className="dofus-panel guides-chain-sticky" style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 800, color: '#fff' }}>
            Étapes ({doneCount}/{totalSteps})
          </span>
          <span className="tabular-nums" style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--kg-accent)' }}>
            {pct}%
          </span>
        </div>

        <div className="dofus-progress-track" style={{ height: 4 }}>
          <div className="dofus-progress-fill shimmer-bar" style={{ width: `${pct}%` }} />
        </div>

        <div style={{ position: 'relative' }}>
          <Search size={12} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: 'var(--kg-text-muted)' }} />
          <input
            type="text"
            className="dofus-input"
            style={{ padding: '4px 8px 4px 26px', fontSize: 11 }}
            placeholder="Chercher étape, PNJ, [x,y]…"
            value={stepSearch}
            onChange={(e) => setStepSearch(e.target.value)}
          />
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
          {filteredSteps.map(({ st, idx, summary }) => {
            const done = doneSet.has(st.id);
            const current = idx === safeIdx;
            return (
              <div
                key={st.id}
                className="guide-row"
                data-current={current}
                onClick={() => goToStep(idx, false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  flexShrink: 0,
                  padding: '6px 8px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: current
                    ? 'color-mix(in srgb, var(--kg-accent) 18%, rgba(0,0,0,0.45))'
                    : 'rgba(255,255,255,0.025)',
                  border: current
                    ? '1px solid color-mix(in srgb, var(--kg-accent) 48%, transparent)'
                    : '1px solid transparent',
                  opacity: done && !current ? 0.52 : 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                  <span style={{ color: done ? '#34d399' : 'var(--kg-text-dim)', display: 'flex', flexShrink: 0 }}>
                    {done ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: current ? 700 : 500,
                      color: current ? '#fff' : 'var(--kg-text)',
                      textDecoration: done ? 'line-through' : 'none',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <strong style={{ color: 'var(--kg-text-dim)', marginRight: 4 }}>{idx + 1}.</strong>
                    {summary}
                  </span>
                </div>
                {ganymedePosition(st) && (
                  <span className="font-mono-coord" style={{ fontSize: 9.5, color: 'var(--kg-accent)', flexShrink: 0 }}>
                    [{st.pos_x},{st.pos_y}]
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT: NATIVE GANYMÈDE FOCUS STEP READER */}
      <div className="dofus-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
        {/* Guide Title & Top Actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <img
              src={guide.node_image || DOFUS_UI_ICONS.guidesDofus}
              alt=""
              style={{ width: 30, height: 30, objectFit: 'contain', flexShrink: 0 }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--kg-accent)' }}>
                Ganymède Officiel · Par {guide.user?.name || 'Ganymède'}
              </div>
              <h3 className="font-dofus" style={{ fontSize: 17, fontWeight: 800, color: '#fff', marginTop: 1 }}>
                {guide.name}
              </h3>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {historyStack.length > 0 && (
              <button type="button" className="dofus-btn" style={{ padding: '4px 9px', fontSize: 11 }} onClick={handlePopHistory}>
                <ArrowLeft size={12} /> Retour : {historyStack[historyStack.length - 1].guideName}
              </button>
            )}
            {onBrowseCatalog && (
              <button type="button" className="dofus-btn" style={{ padding: '4px 9px', fontSize: 11 }} onClick={onBrowseCatalog}>
                Changer de guide
              </button>
            )}
            {onFollowInHud && (
              <button
                type="button"
                className="dofus-btn dofus-btn-primary"
                style={{ padding: '4px 10px', fontSize: 11 }}
                onClick={() =>
                  onFollowInHud({
                    kind: 'ganymede',
                    guideId: guide.id,
                    guideName: guide.name,
                  })
                }
              >
                <PanelRight size={12} /> Suivre dans le HUD
              </button>
            )}
            {onOpenExternal && (
              <button
                type="button"
                className="dofus-btn"
                style={{ padding: '4px 8px', fontSize: 11 }}
                onClick={() => onOpenExternal(ganymedeWebUrl(guide.id))}
                title="Ouvrir sur ganymede-app.com"
              >
                <ExternalLink size={11} /> Ganymède
              </button>
            )}
          </div>
        </div>

        {/* HERO STEP CARD */}
        <article key={activeStep.id} className="gany-card step-enter">
          {/* Step Header + Jump input + Auto-travel */}
          <div className="gany-card-head">
            <div className="gany-step-badge">
              <button
                type="button"
                className={`gany-step-num ${isStepDone ? 'done' : ''}`}
                style={{ border: 'none', cursor: 'pointer' }}
                onClick={() => toggleStepAndAdvance(false)}
                title={isStepDone ? 'Décocher cette étape' : 'Valider cette étape'}
              >
                {isStepDone ? <Check size={14} /> : safeIdx + 1}
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const num = parseInt(stepInput, 10);
                  if (!Number.isNaN(num)) goToStep(num - 1, false);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--kg-text-muted)', fontWeight: 700 }}
              >
                <span>Étape</span>
                <input
                  type="text"
                  value={stepInput}
                  onChange={(e) => setStepInput(e.target.value.replace(/[^0-9]/g, ''))}
                  onBlur={() => {
                    const num = parseInt(stepInput, 10);
                    if (!Number.isNaN(num)) goToStep(num - 1, false);
                    else setStepInput(String(safeIdx + 1));
                  }}
                  className="dofus-input tabular-nums"
                  style={{ width: 48, padding: '2px 6px', textAlign: 'center', fontSize: 11.5, fontWeight: 800, height: 24 }}
                />
                <span>/ {totalSteps}</span>
              </form>

              {position && (
                <span className="dofus-badge" style={{ fontSize: 10.5 }}>
                  <Navigation size={10} /> {position.world}
                </span>
              )}
            </div>

            <button
              type="button"
              className="gany-toggle-pill"
              aria-pressed={fullAutoChain}
              onClick={() => {
                setFullAutoChain((v) => {
                  const next = !v;
                  localStorage.setItem('dodex_hud_autochain', next ? '1' : '0');
                  return next;
                });
              }}
              title="Envoyer automatiquement le /travel de l'étape suivante après validation"
            >
              <span className="gany-toggle-track">
                <span className="gany-toggle-knob" />
              </span>
              <Zap size={11} />
              <span>Auto-travel suivant</span>
            </button>
          </div>

          {/* GPS & Nearest Zaap Bar */}
          {position && (
            <div className="gany-gps-strip">
              <CoordChip x={position.x} y={position.y} label={position.world} onTravel={onTravel} showZaap={position.mainWorld} />
              {nearestZaapInfo && (
                nearestZaapInfo.distance === 0 ? (
                  <span className="gany-walk-pill">
                    <img src={DOFUS_UI_ICONS.zaapPortal} alt="" style={{ width: 13, height: 13 }} />
                    Sur le Zaap {nearestZaapInfo.zaap.name}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="gany-zaap-btn"
                    onClick={() =>
                      onTravel(nearestZaapInfo.zaap.x, nearestZaapInfo.zaap.y, `Zaap ${nearestZaapInfo.zaap.name}`)
                    }
                  >
                    <img src={DOFUS_UI_ICONS.zaapPortal} alt="" style={{ width: 14, height: 14 }} />
                    Zaap {nearestZaapInfo.zaap.name}
                    <span className="font-mono-coord" style={{ opacity: 0.85 }}>
                      [{nearestZaapInfo.zaap.x},{nearestZaapInfo.zaap.y}]
                    </span>
                    <span style={{ fontSize: 10, opacity: 0.78 }}>
                      · {nearestZaapInfo.distance} map{nearestZaapInfo.distance > 1 ? 's' : ''}
                    </span>
                  </button>
                )
              )}
            </div>
          )}

          {/* NATIVE RICH GANYMÈDE CONTENT */}
          <GanymedeRichContent
            html={activeStep.web_text}
            stepId={activeStep.id}
            checkedTasks={progress.checkedTasks}
            onToggleTask={handleToggleTask}
            onTravel={onTravel}
            onJumpGuideStep={handleJumpGuideStep}
            questIds={questIds}
            onCopy={handleCopy}
            onOpenQuest={onOpenLiveQuest}
            onClickItemTag={handleClickItemTag}
            onOpenImage={(url, alt) => setLightboxImg({ url, alt })}
          />

          {toastMsg && (
            <div style={{ fontSize: 11, color: '#6ee7b7', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <ShoppingBag size={12} /> {toastMsg}
            </div>
          )}

          {/* STICKY FOOTER CONTROLS */}
          <div className="gany-footer">
            <button
              type="button"
              className="dofus-btn"
              style={{ minHeight: 42, padding: '0 14px', fontWeight: 700 }}
              disabled={safeIdx <= 0}
              onClick={() => goToStep(safeIdx - 1, false)}
              title="Étape précédente (←)"
            >
              <ChevronLeft size={16} /> Précédent
            </button>

            <button
              type="button"
              className={`dofus-btn gany-main-cta ${isStepDone ? 'dofus-btn-emerald' : 'dofus-btn-accent'}`}
              onClick={() => toggleStepAndAdvance(true)}
            >
              {isStepDone ? <CheckCircle2 size={16} /> : <Check size={16} />}
              {isStepDone
                ? 'Étape validée (décocher)'
                : safeIdx < totalSteps - 1
                  ? 'Valider & Étape suivante'
                  : 'Terminer le guide'}
              {!isStepDone && safeIdx < totalSteps - 1 && <ChevronRight size={16} />}
            </button>

            <button
              type="button"
              className="dofus-btn"
              style={{ minHeight: 42, padding: '0 14px', fontWeight: 700 }}
              disabled={safeIdx >= totalSteps - 1}
              onClick={() => goToStep(safeIdx + 1, false)}
              title="Étape suivante sans valider (→)"
            >
              Suivant <ChevronRight size={16} />
            </button>
          </div>
        </article>

      </div>

      {lightboxImg && (
        <HintBubbleOverlay
          images={[lightboxImg]}
          initialIndex={0}
          title={`${guide.name} — Étape ${safeIdx + 1}`}
          coords={position ? [{ x: position.x, y: position.y }] : []}
          onTravel={onTravel}
          onClose={() => setLightboxImg(null)}
        />
      )}
    </div>
  );
};
