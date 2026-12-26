import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import './QuestPicker.css';
import type { CharacterProfile, CurrentQuest, LiveQuestSummary } from '../types/dofus';
import { activeQuestOf, GUIDE_QUESTS, recommendQuests } from '../lib/currentQuest';
import { fetchQuestCategories, searchQuests } from '../services/dofusdb';

const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

interface Props {
  profile: CharacterProfile;
  onChoose: (quest: CurrentQuest | null) => void;
  onClose: () => void;
}

/** Fenêtre de choix de la quête en cours : conseils, recherche dans toutes les quêtes du jeu, ou aucune. */
export const QuestPicker: React.FC<Props> = ({ profile, onChoose, onClose }) => {
  const [query, setQuery] = useState('');
  const [live, setLive] = useState<LiveQuestSummary[]>([]);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [categories, setCategories] = useState<Map<number, string>>(new Map());
  const current = activeQuestOf(profile);
  const advice = recommendQuests(profile, 5);
  const q = plain(query.trim());

  useEffect(() => {
    fetchQuestCategories().then((list) => setCategories(new Map(list.map((c) => [c.id, c.name])))).catch(() => {});
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setLive([]);
    if (q.length < 2) { setState('idle'); return undefined; }
    let stop = false;
    setState('loading');
    const timer = setTimeout(() => {
      searchQuests({ query: q, limit: 25 })
        .then((res) => { if (!stop) { setLive(res.quests); setState('idle'); } })
        .catch(() => { if (!stop) setState('error'); });
    }, 250);
    return () => { stop = true; clearTimeout(timer); };
  }, [q]);

  const local = q.length < 2 ? [] : GUIDE_QUESTS.filter((x, i, all) => plain(x.name).includes(q) && all.findIndex((y) => y.id === x.id) === i).slice(0, 12);
  const others = live.filter((x) => !local.some((y) => y.id === x.id));
  const choose = (quest: CurrentQuest | null) => { onChoose(quest); onClose(); };
  const row = (id: number, name: string, detail: string, quest: CurrentQuest, icon?: string) => {
    const done = profile.completedQuestIds.includes(id);
    return (
      <button key={id} type="button" className="qp-row" disabled={done} aria-pressed={current?.id === id} onClick={() => choose(quest)}>
        {icon && <img src={icon} alt="" />}
        <span>{name}<small>{detail}</small></span>
        <b>{done ? 'Terminée' : current?.id === id ? 'En cours' : 'Choisir'}</b>
      </button>
    );
  };

  return createPortal(
    <div className="qp-veil" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="qp" role="dialog" aria-modal="true" aria-label="Choisir ma quête en cours">
        <header>
          <h2 className="font-dofus">Ma quête en cours</h2>
          <button type="button" className="dofus-btn-icon" aria-label="Fermer" onClick={onClose}><X size={15} /></button>
        </header>
        <label className="qp-find"><Search size={14} />
          <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cherche parmi toutes les quêtes du jeu…" />
        </label>
        <div className="qp-list">
          {q.length < 2 ? (
            <>
              <button type="button" className="qp-row" aria-pressed={!current} onClick={() => choose(null)}>
                <span>Aucune quête<small>L'app te propose des recommandations</small></span>
                <b>{current ? 'Choisir' : 'Actuel'}</b>
              </button>
              <h3>Recommandées pour ton niveau ({profile.level})</h3>
              {advice.length
                ? advice.map(({ quest, why }) => row(quest.id, quest.name, why, { id: quest.id, name: quest.name, roadmapId: quest.roadmapId }, quest.iconUrl))
                : <p>Aucune quête de guide à ta portée. Cherche une quête par son nom.</p>}
            </>
          ) : (
            <>
              {local.map((x) => row(x.id, x.name, `Niv. ${x.level} · ${x.guideName}`, { id: x.id, name: x.name, roadmapId: x.roadmapId }, x.iconUrl))}
              {others.map((x) => {
                const categoryName = categories.get(x.categoryId) ?? 'Quêtes';
                return row(x.id, x.name, `Niv. ${x.levelMin} · ${categoryName}`, { id: x.id, name: x.name, categoryId: x.categoryId, categoryName });
              })}
              {state === 'loading' && <p>Recherche…</p>}
              {state === 'error' && <p>DofusDB ne répond pas : seules les quêtes des guides sont affichées.</p>}
              {state === 'idle' && !local.length && !others.length && <p>Aucune quête trouvée.</p>}
            </>
          )}
        </div>
      </section>
    </div>,
    document.body,
  );
};
