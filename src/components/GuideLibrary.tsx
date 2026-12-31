import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ChevronRight, Loader2, PanelRight, Trash2 } from './DofusGlyphs';
import { ActiveGuideFocus, CharacterProfile, CustomGuide, DofusCategory } from '../types/dofus';
import { DOFUS_ROADMAPS } from '../data/roadmaps';
import { PROGRESSION_GUIDES } from '../data/progressionGuides';
import { DOFUS_UI_ICONS, getOfficialQuestCategoryIcon } from '../data/uiIcons';
import { fetchGanymedeCatalog, GanymedeGuideSummary, loadGanymedeProgress } from '../services/ganymede';
import { TougliGuideSummary } from '../services/tougli';
import './GuideLibrary.css';

export type GuideGoal = '' | 'dofus' | 'zone' | 'progress' | 'align' | 'mine';

const GOALS: { id: GuideGoal; label: string; detail: string; icon: string }[] = [
  { id: 'dofus', label: 'Obtenir un Dofus', detail: 'Émeraude, Pourpre, Vulbis…', icon: DOFUS_UI_ICONS.dofusEmeraude },
  { id: 'zone', label: 'Finir une zone', detail: 'Incarnam, Frigost, Pandala…', icon: DOFUS_UI_ICONS.dofusGlaces },
  { id: 'progress', label: 'Monter de niveau', detail: 'Parcours complets de 1 à 200', icon: DOFUS_UI_ICONS.beginnerManual },
  { id: 'align', label: 'Alignement et ornements', detail: 'Bonta, Brâkmar, ordres…', icon: DOFUS_UI_ICONS.dofusIvoire ?? DOFUS_UI_ICONS.questsScroll },
  { id: 'mine', label: 'Mes guides', detail: 'Ceux que tu crées ou importes', icon: DOFUS_UI_ICONS.trophyGold },
];

interface Entry {
  key: string; name: string; meta: string; icon: string; goal: GuideGoal; source: string;
  focus: ActiveGuideFocus; pct?: number; started?: string; customId?: string;
}

const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const ganyGoal = (name: string): GuideGoal => {
  const n = plain(name);
  if (/alignement|ordre|ornement/.test(n)) return 'align';
  if (/\[gp0\]|guide complet|1 ?(->|→|a) ?200/.test(n)) return 'progress';
  return /dofus|dofawa|dokoko|dolmanax|domakuro|dorigami|dotruche|ocre/.test(n) ? 'dofus' : 'zone';
};

const ganyEntry = (g: GanymedeGuideSummary, profileMap: ReturnType<typeof loadGanymedeProgress>, source: string): Entry => {
  const tag = g.name.match(/^\s*\[([^\]]+)\]\s*/);
  const mine = profileMap[String(g.id)];
  const title = (tag ? g.name.slice(tag[0].length) : g.name).trim() || g.name;
  return {
    key: `gany:${g.id}`,
    // Certains auteurs écrivent tout en capitales
    name: title === title.toUpperCase() && title.length > 6 ? title.toLowerCase().replace(/(^|[\s\-(+'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : title,
    meta: [source, tag?.[1], source === 'Communauté' ? g.user?.name : ''].filter(Boolean).join(' · '),
    icon: g.node_image || DOFUS_UI_ICONS.guidesDofus,
    goal: ganyGoal(g.name),
    source,
    focus: { kind: 'ganymede', guideId: g.id, guideName: g.name },
    started: mine && (mine.currentStepIndex > 0 || mine.doneStepIds.length > 0) ? `Étape ${mine.currentStepIndex + 1}` : undefined,
  };
};

export const focusKey = (f: ActiveGuideFocus) =>
  f.kind === 'ganymede' ? `gany:${f.guideId}` : f.kind === 'tougli' ? `tougli:${f.slug}`
    : f.kind === 'category' ? `cat:${f.categoryId}` : f.kind === 'custom' ? `custom:${f.customGuideId}` : `roadmap:${f.roadmapId}`;

export function GuideLibrary({
  profile, guideFocus, goal, onGoal, customGuides, categories, gpGuides, tougliGuides,
  onOpen, onFollowInHud, onDeleteCustom, onLearn, mineTools,
}: {
  profile: CharacterProfile; guideFocus: ActiveGuideFocus; goal: GuideGoal; onGoal: (g: GuideGoal) => void;
  customGuides: CustomGuide[]; categories: DofusCategory[]; gpGuides: GanymedeGuideSummary[]; tougliGuides: TougliGuideSummary[];
  onOpen: (f: ActiveGuideFocus) => void; onFollowInHud: (f: ActiveGuideFocus) => void;
  onDeleteCustom: (id: string) => void; onLearn: () => void; mineTools: React.ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('');
  const [community, setCommunity] = useState<GanymedeGuideSummary[] | null>(null);
  const [communityError, setCommunityError] = useState(false);
  const [ganyProgress, setGanyProgress] = useState(() => loadGanymedeProgress(profile.id));
  useEffect(() => {
    const read = () => setGanyProgress(loadGanymedeProgress(profile.id));
    read();
    window.addEventListener('dodex:gany-progress', read);
    return () => window.removeEventListener('dodex:gany-progress', read);
  }, [profile.id]);
  const words = plain(query.trim());
  // Les guides de joueurs sont nombreux : on ne les charge que si on en a besoin.
  const wantCommunity = source === 'Communauté' || words.length > 2;
  useEffect(() => {
    if (!wantCommunity || community || communityError) return;
    let alive = true;
    Promise.all([fetchGanymedeCatalog('certified'), fetchGanymedeCatalog('public')])
      .then(([a, b]) => { if (alive) setCommunity([...new Map([...a, ...b].map((g) => [g.id, g])).values()]); })
      .catch(() => { if (alive) setCommunityError(true); });
    return () => { alive = false; };
  }, [wantCommunity, community, communityError]);

  const entries = useMemo<Entry[]>(() => {
    const done = new Set(profile.completedQuestIds);
    const share = (ids: number[]) => {
      const n = ids.filter((id) => done.has(id)).length;
      return { pct: ids.length ? Math.round((n / ids.length) * 100) : 0, started: n ? `${n}/${ids.length} quêtes` : undefined };
    };
    const roadmap = (r: (typeof DOFUS_ROADMAPS)[number], g: GuideGoal): Entry => ({
      key: `roadmap:${r.id}`, name: r.name, meta: `DODEX · Niv. ${r.level}`, icon: r.iconUrl, goal: g, source: 'DODEX',
      focus: { kind: 'roadmap', roadmapId: r.id }, ...share(r.phases.flatMap((p) => p.quests).map((q) => q.dofusdbId)),
    });
    const official = new Set(gpGuides.map((g) => g.id));
    return [
      ...customGuides.map((c): Entry => {
        const n = c.steps.filter((s) => profile.completedStepIds.includes(s.id)).length;
        return {
          key: `custom:${c.id}`, name: c.name, meta: `${c.steps.length} étapes · ${c.author}`, icon: DOFUS_UI_ICONS.questsScroll, goal: 'mine', source: 'Mes guides',
          focus: { kind: 'custom', customGuideId: c.id }, customId: c.id,
          pct: Math.round((n / Math.max(1, c.steps.length)) * 100), started: n ? `${n}/${c.steps.length} étapes` : undefined,
        };
      }),
      ...DOFUS_ROADMAPS.map((r) => roadmap(r, 'dofus')),
      ...PROGRESSION_GUIDES.map((r) => roadmap(r, /alignement/i.test(r.name) ? 'align' : /1\s*→\s*(80|200)/.test(r.name) ? 'progress' : 'zone')),
      ...gpGuides.map((g) => ganyEntry(g, ganyProgress, 'Ganymède')),
      ...tougliGuides.map((g): Entry => ({
        key: `tougli:${g.url}`, name: g.title, meta: `Tougli · Niv. ${g.optimalLevel}`, icon: g.imageUrl || DOFUS_UI_ICONS.dofusEmeraude, source: 'Tougli',
        goal: /dofus/i.test(g.categoryFr) ? 'dofus' : /zone/i.test(g.categoryFr) ? 'zone' : /alignement|ornement/i.test(g.categoryFr) ? 'align' : 'progress',
        focus: { kind: 'tougli', slug: g.url, title: g.title }, ...share(g.allQuestIds),
      })),
      ...categories.map((c): Entry => ({
        key: `cat:${c.id}`, name: c.name, meta: 'DODEX · toutes les quêtes', icon: getOfficialQuestCategoryIcon(c.name), source: 'DODEX',
        goal: /alignement|ordre/i.test(c.name) ? 'align' : 'zone', focus: { kind: 'category', categoryId: c.id, categoryName: c.name },
      })),
      ...(community || []).filter((g) => !official.has(g.id)).map((g) => ganyEntry(g, ganyProgress, 'Communauté')),
    ];
  }, [profile, customGuides, gpGuides, tougliGuides, categories, community, ganyProgress]);

  const current = focusKey(guideFocus);
  const shown = entries.filter((e) => (!goal || e.goal === goal) && (!source || e.source === source) && (!words || plain(e.name + ' ' + e.meta).includes(words)));
  const home = !goal && !words && !source;
  const started = entries.filter((e) => e.started && (e.pct ?? 0) < 100 && e.key !== current);
  const now = entries.find((e) => e.key === current);
  const starters = ['gany:2747', 'tougli:dofus-argente'].map((k) => entries.find((e) => e.key === k)).filter(Boolean) as Entry[];
  const firstRoadmap = entries.find((e) => e.goal === 'progress' && e.source === 'DODEX');
  if (firstRoadmap) starters.push(firstRoadmap);
  const resume = [now, ...started.slice(0, now ? 5 : 6)].filter(Boolean) as Entry[];
  const newcomers = starters.filter((e) => !resume.includes(e));

  const card = (e: Entry) => (
    <article key={e.key} className="gl-card" data-current={e.key === current || undefined}>
      <button type="button" className="gl-open" onClick={() => onOpen(e.focus)}>
        <img src={e.icon} alt="" loading="lazy" />
        <span><strong>{e.name}</strong><small>{e.key === current ? 'En cours' : e.started ? `${e.source} · ${e.started}` : e.meta}</small></span>
      </button>
      <button type="button" className="gl-side" title="Suivre dans le HUD" onClick={() => onFollowInHud(e.focus)}><PanelRight size={14} /></button>
      {e.customId && <button type="button" className="gl-side" title="Supprimer ce guide" onClick={() => onDeleteCustom(e.customId!)}><Trash2 size={13} /></button>}
      {!!e.pct && <i className="gl-bar" style={{ width: `${e.pct}%` }} />}
    </article>
  );

  return (
    <div className="gl anim-fade-up">
      <div className="gl-tools">
        <label className="gl-search">
          <Search size={15} />
          <input type="text" placeholder="Chercher un guide, un Dofus, une zone…" value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button type="button" aria-label="Effacer la recherche" onClick={() => setQuery('')}><X size={13} /></button>}
        </label>
        {!home && (
          <div className="gl-sources" role="group" aria-label="Auteur des guides">
            {(goal === 'mine' ? [] : ['', 'DODEX', 'Ganymède', 'Tougli', 'Communauté']).map((s) => (
              <button key={s} type="button" aria-pressed={source === s} onClick={() => setSource(s)}>{s || 'Tous les auteurs'}</button>
            ))}
          </div>
        )}
      </div>

      {home ? <>
        {resume.length > 0 && <section><h3>Reprendre</h3><div className="gl-grid">{resume.map(card)}</div></section>}
        <section>
          <h3>Qu’est-ce que tu veux faire ?</h3>
          <div className="gl-goals">
            {GOALS.map((g) => (
              <button key={g.id} type="button" onClick={() => onGoal(g.id)}>
                <img src={g.icon} alt="" /><span><strong>{g.label}</strong><small>{g.detail}</small></span><ChevronRight size={15} />
              </button>
            ))}
            <button type="button" onClick={onLearn}>
              <img src={DOFUS_UI_ICONS.questsScroll} alt="" /><span><strong>Apprendre le jeu</strong><small>Combat, éléments, équipement, kamas</small></span><ChevronRight size={15} />
            </button>
          </div>
        </section>
        {newcomers.length > 0 && <section><h3>Pour bien démarrer</h3><div className="gl-grid">{newcomers.map(card)}</div></section>}
      </> : (
        <section>
          <h3>
            {goal && <button type="button" className="gl-back" onClick={() => { onGoal(''); setSource(''); }}>Tous les guides</button>}
            {goal ? <><ChevronRight size={13} />{GOALS.find((g) => g.id === goal)!.label}</> : words ? 'Résultats' : source}
            <em>{shown.length}</em>
          </h3>
          {goal === 'mine' && <div className="gl-mine">{mineTools}</div>}
          {goal === 'mine' && !shown.length && <p className="gl-note">Écris tes propres étapes ou importe un fichier : elles se suivent comme les autres, HUD compris.</p>}
          <div className="gl-grid">{shown.slice(0, 150).map(card)}</div>
          {shown.length > 150 && <p className="gl-note">Et {shown.length - 150} autres : précise ta recherche.</p>}
          {wantCommunity && !community && !communityError && <p className="gl-note"><Loader2 size={13} style={{ animation: 'spin 1s linear infinite' }} /> Recherche dans les guides de joueurs…</p>}
          {source === 'Communauté' && communityError && <p className="gl-note">Les guides de joueurs ne répondent pas. <button type="button" className="gl-back" onClick={() => setCommunityError(false)}>Réessayer</button></p>}
          {!shown.length && goal !== 'mine' && !(wantCommunity && !community && !communityError) && <p className="gl-note">Aucun guide ne correspond.</p>}
        </section>
      )}
    </div>
  );
}
