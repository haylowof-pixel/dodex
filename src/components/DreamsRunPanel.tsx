import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { DREAM_BOSSES, DREAM_MODIFIERS, isLocked, type DreamBoss, type DreamElement, type DreamModifier } from '../data/dreamsData';
import './DreamsRunPanel.css';

const ELEMENTS: DreamElement[] = ['Terre', 'Feu', 'Eau', 'Air'];
const ELEMENT_COLOR: Record<DreamElement, string> = { Terre: '#d9a066', Feu: '#fb7185', Eau: '#60a5fa', Air: '#34d399', Neutre: '#cbd5e1' };
const START_FLOOR = 200;

interface Room { boss?: string; boss2?: string; mod?: string }
interface Fight extends Room { at: number; floor: number; won: boolean }
interface Run { at: number; floor: number; reflets: number; end: 'fin' | 'mort' | 'abandon' }
interface Saved { elements: DreamElement[]; rooms: Room[]; current: Room | null; fights: Fight[] }

const END_LABEL: Record<Run['end'], string> = { fin: 'Terminée', mort: 'Mort', abandon: 'Abandon' };
const EMPTY: Saved = { elements: [], rooms: [{}, {}], current: null, fights: [] };

const bossOf = new Map(DREAM_BOSSES.map((b) => [b.name, b]));
const modOf = new Map(DREAM_MODIFIERS.map((m) => [m.name, m]));
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plural = (n: number) => (n > 1 ? 's' : '');

function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}

/** L'élément du joueur qui passe le mieux sur ce boss, et la part des dégâts qui passe. */
function bestHit(boss: DreamBoss, elements: DreamElement[]) {
  return (elements.length ? elements : ELEMENTS)
    .map((e) => ({ e, pass: 100 - boss.res[e] }))
    .sort((a, b) => b.pass - a.pass)[0];
}

/** Combats déjà joués avec ce boss ou ce modificateur. */
function record(fights: Fight[], name: string) {
  const seen = fights.filter((f) => f.boss === name || f.boss2 === name || f.mod === name);
  return { won: seen.filter((f) => f.won).length, lost: seen.filter((f) => !f.won).length };
}

/** Note d'une salle : dégâts qui passent sur le boss le plus résistant, puis ce que tes combats passés ont donné. */
function judge(room: Room, elements: DreamElement[], fights: Fight[]) {
  const bosses = [room.boss, room.boss2].flatMap((n) => bossOf.get(n ?? '') ?? []);
  if (!bosses.length) return null;
  const hits = bosses.map((boss) => ({ boss, ...bestHit(boss, elements) }));
  const past = [room.boss, room.boss2, room.mod].flatMap((name) => (name ? [{ name, ...record(fights, name) }] : [])).filter((p) => p.won + p.lost);
  const memory = past.reduce((n, p) => n + Math.max(-45, Math.min(20, p.won * 5 - p.lost * 15)), 0);
  // Boss invulnérable au départ : ses vraies résistances sont inconnues, la salle n'est pas comparable.
  return { hits, past, score: bosses.some(isLocked) ? null : Math.min(...hits.map((h) => h.pass)) + memory };
}

const Search: React.FC<{ label: string; value?: string; names: string[]; onChange: (name?: string) => void }> = ({ label, value, names, onChange }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const found = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    return names.filter((n) => words.every((w) => fold(n).includes(w))).slice(0, 30);
  }, [names, query]);
  const pick = (name?: string) => { onChange(name); setQuery(''); setOpen(false); };

  if (value) {
    return (
      <div className="dr-picked"><span>{value}</span>
        <button type="button" aria-label={`Retirer ${value}`} onClick={() => pick()}><X size={12} /></button>
      </div>
    );
  }
  return (
    <div className="dr-search" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <input className="dofus-input" aria-label={label} placeholder={label} value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && found[0] && query) pick(found[0]);
          if (e.key === 'Escape') setOpen(false);
        }} />
      {open && (
        <div className="dr-options">
          {found.map((n) => <button key={n} type="button" onClick={() => pick(n)}>{n}</button>)}
          {!found.length && <small>Aucun résultat</small>}
        </div>
      )}
    </div>
  );
};

const ModifierText: React.FC<{ mod: DreamModifier }> = ({ mod }) => (
  <p className="dr-mod">
    {mod.text ?? (mod.effects
      ? <>{mod.effects.join(' · ')} <em>(effets lus dans les données, cible et déclencheur inconnus)</em></>
      : <em>Effet non décrit dans les données du jeu.</em>)}
  </p>
);

interface Props {
  profileId: string;
  floor: number;
  setFloor: React.Dispatch<React.SetStateAction<number>>;
  reflets: number;
  setReflets: React.Dispatch<React.SetStateAction<number>>;
}

/** Aide pendant une run : compare les salles proposées, note le résultat, et s'en sert pour les choix suivants. */
export const DreamsRunPanel: React.FC<Props> = ({ profileId, floor, setFloor, reflets, setReflets }) => {
  const historyKey = `dodex_dreams_history_${profileId}`;
  const stateKey = `dodex_dreams_rooms_${profileId}`;
  const [runs, setRuns] = useState<Run[]>(() => read(historyKey, []));
  const [state, setState] = useState<Saved>(() => ({ ...EMPTY, ...read<Partial<Saved>>(stateKey, {}) }));
  const [wiping, setWiping] = useState(false);
  useEffect(() => { localStorage.setItem(historyKey, JSON.stringify(runs.slice(0, 30))); }, [historyKey, runs]);
  useEffect(() => { localStorage.setItem(stateKey, JSON.stringify({ ...state, fights: state.fights.slice(0, 400) })); }, [stateKey, state]);

  const { elements, rooms, current, fights } = state;
  const bossNames = useMemo(() => DREAM_BOSSES.map((b) => b.name), []);
  const modNames = useMemo(() => DREAM_MODIFIERS.map((m) => m.name), []);
  const verdicts = rooms.map((r) => judge(r, elements, fights));
  const judged = verdicts.flatMap((v) => (v ? [v.score] : []));
  const scores = judged.filter((s) => s !== null);
  const top = Math.max(...scores);
  const comparable = judged.length > 1 && scores.length === judged.length;
  const best = comparable && scores.filter((s) => s === top).length === 1 ? verdicts.findIndex((v) => v?.score === top) : -1;

  const editRoom = (i: number, patch: Room) => setState((s) => ({ ...s, rooms: s.rooms.map((r, k) => (k === i ? { ...r, ...patch } : r)) }));
  const toggleElement = (e: DreamElement) => setState((s) => ({ ...s, elements: s.elements.includes(e) ? s.elements.filter((x) => x !== e) : [...s.elements, e] }));
  const endRun = (end: Run['end']) => {
    setRuns((prev) => [{ at: Date.now(), floor, reflets, end }, ...prev]);
    setFloor(START_FLOOR);
    setReflets(0);
    setState((s) => ({ ...s, current: null, rooms: EMPTY.rooms }));
  };
  const finish = (won: boolean) => {
    if (!current) return;
    const fight: Fight = { ...current, at: Date.now(), floor, won };
    setState((s) => ({ ...s, current: null, rooms: EMPTY.rooms, fights: [fight, ...s.fights] }));
    if (won) setFloor((f) => f + 1); else endRun('mort');
  };

  const killers = useMemo(() => {
    const count = new Map<string, number>();
    for (const f of fights) if (!f.won) for (const n of [f.boss, f.boss2, f.mod]) if (n) count.set(n, (count.get(n) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [fights]);
  const bestFloor = runs.reduce((n, r) => Math.max(n, r.floor), 0);
  const average = runs.length ? Math.round(runs.reduce((n, r) => n + r.floor, 0) / runs.length) : 0;

  return (
    <section className="dodex-surface-quiet dreams-run">
      <header>
        <div>
          <h3 className="font-dofus">{current ? `Combat en cours, étage ${floor}` : `Quelle salle prendre à l'étage ${floor} ?`}</h3>
          <p>{current
            ? 'Dis comment ça s\'est fini : DODEX s\'en souviendra pour tes prochains choix.'
            : 'Entre les salles proposées en jeu. DODEX les compare avec les vraies résistances des boss et tes combats passés. Le modificateur n\'est pas noté : lis son effet.'}</p>
        </div>
        <div className="dr-elements" role="group" aria-label="Tes éléments">
          <small>Tu tapes</small>
          {ELEMENTS.map((e) => (
            <button key={e} type="button" className="dofus-btn" aria-pressed={elements.includes(e)} style={{ '--el': ELEMENT_COLOR[e] } as React.CSSProperties} onClick={() => toggleElement(e)}>{e}</button>
          ))}
        </div>
      </header>

      {current ? (
        <div className="dr-room is-best">
          <b>{[current.boss, current.boss2].filter(Boolean).join(' + ')}</b>
          {current.mod && <><span>{current.mod}</span><ModifierText mod={modOf.get(current.mod)!} /></>}
          <div className="dr-actions">
            <button type="button" className="dofus-btn dofus-btn-primary" onClick={() => finish(true)}>Gagné, étage {floor + 1}</button>
            <button type="button" className="dofus-btn" onClick={() => finish(false)}>Mort, fin de la run</button>
            <button type="button" className="dofus-btn" onClick={() => setState((s) => ({ ...s, current: null }))}>Changer de salle</button>
          </div>
        </div>
      ) : (
        <>
          <div className="dr-rooms">
            {rooms.map((room, i) => {
              const v = verdicts[i];
              return (
                <div key={i} className={`dr-room ${i === best ? 'is-best' : ''}`}>
                  <div className="dr-title"><b>Salle {'ABC'[i]}</b>{i === best && <span>Boss le plus favorable</span>}</div>
                  <Search label="Boss" value={room.boss} names={bossNames} onChange={(boss) => editRoom(i, boss ? { boss } : { boss: undefined, boss2: undefined })} />
                  {room.boss && <Search label="Deuxième boss (si présent)" value={room.boss2} names={bossNames} onChange={(boss2) => editRoom(i, { boss2 })} />}
                  <Search label="Modificateur" value={room.mod} names={modNames} onChange={(mod) => editRoom(i, { mod })} />
                  {room.mod && modOf.has(room.mod) && <ModifierText mod={modOf.get(room.mod)!} />}
                  {v?.hits.map((h) => (
                    <p key={h.boss.id} className="dr-hit">
                      <img src={h.boss.img} alt="" loading="lazy" />
                      {isLocked(h.boss)
                        ? <span>{h.boss.name} : invulnérable tant que sa mécanique n'est pas faite. Salle non comparable.</span>
                        : <span>{h.boss.name} : tape <b style={{ color: ELEMENT_COLOR[h.e] }}>{h.e}</b>, {Math.max(0, h.pass)} % des dégâts passent.</span>}
                    </p>
                  ))}
                  {v?.past.map((p) => (
                    <p key={p.name} className={p.lost > p.won ? 'dr-bad' : 'dr-good'}>{p.name} : {p.won} victoire{plural(p.won)}, {p.lost} mort{plural(p.lost)}.</p>
                  ))}
                  <button type="button" className={`dofus-btn ${i === best ? 'dofus-btn-primary' : ''}`} disabled={!room.boss} onClick={() => setState((s) => ({ ...s, current: room }))}>Je prends cette salle</button>
                </div>
              );
            })}
          </div>
          <div className="dr-actions">
            {rooms.length < 3
              ? <button type="button" className="dofus-btn" onClick={() => setState((s) => ({ ...s, rooms: [...s.rooms, {}] }))}>Ajouter une salle</button>
              : <button type="button" className="dofus-btn" onClick={() => setState((s) => ({ ...s, rooms: s.rooms.slice(0, 2) }))}>Retirer la salle C</button>}
            <span />
            <button type="button" className="dofus-btn" onClick={() => endRun('fin')}>Terminer la run</button>
            <button type="button" className="dofus-btn" onClick={() => endRun('abandon')}>Abandonner</button>
          </div>
        </>
      )}

      <footer>
        {runs.length || fights.length ? (
          <>
            <div className="dr-stats">
              <b className="font-dofus">Tes runs</b>
              {runs.length > 0 && <><span>Meilleur étage <b>{bestFloor}</b></span><span>Moyenne <b>{average}</b></span></>}
              <span>Salles gagnées <b>{fights.filter((f) => f.won).length} sur {fights.length}</b></span>
              {killers.length > 0 && <span>Ce qui te tue : <b>{killers.map(([n, c]) => `${n} (${c})`).join(', ')}</b></span>}
            </div>
            {runs.slice(0, 6).map((r) => (
              <div key={r.at} className="dr-line">
                <span>{new Date(r.at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</span>
                <b>Étage {r.floor}</b>
                <span>{r.reflets.toLocaleString('fr-FR')} reflets</span>
                <span className={`is-${r.end}`}>{END_LABEL[r.end]}</span>
              </div>
            ))}
            <button type="button" className="dofus-btn" onBlur={() => setWiping(false)}
              onClick={() => { if (!wiping) { setWiping(true); return; } setRuns([]); setState((s) => ({ ...s, fights: [] })); setWiping(false); }}>
              {wiping ? 'Cliquer encore pour tout effacer' : 'Effacer l\'historique'}
            </button>
          </>
        ) : <p>Aucun combat noté. Plus tu en notes, plus la comparaison tient compte de ce qui te réussit.</p>}
      </footer>
    </section>
  );
};
