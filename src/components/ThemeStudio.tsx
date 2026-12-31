import React, { useEffect, useRef, useState } from 'react';
import { Copy, Pencil, Plus, Shuffle } from 'lucide-react';
import { Trash2 } from './DofusGlyphs';
import { AppSettings, CustomTheme } from '../types/dofus';
import { applyTheme, buildTheme, currentTheme, hslToHex, MAX_CUSTOM_THEMES, pickTheme, readThemeCode, THEME_PRESETS, themeCode, ThemePreset } from '../data/themes';
import './GuideLibrary.css';
import './ThemeStudio.css';

const NEW_THEME = 'dodex_new_theme';
/** Ouvre le créateur depuis un autre endroit de l'app, que les réglages soient déjà affichés ou non. */
export function askNewTheme() {
  sessionStorage.setItem(NEW_THEME, '1');
  window.dispatchEvent(new Event(NEW_THEME));
}

const GLOWS = [['0.45', 'Discrète'], ['0.85', 'Moyenne'], ['1.15', 'Forte']];

function randomColors() {
  const h = Math.random() * 360;
  const gap = [35, 60, 150, 180, 210][Math.floor(Math.random() * 5)];
  return {
    accent: hslToHex(h, 70 + Math.random() * 25, 55 + Math.random() * 10),
    secondary: hslToHex((h + gap) % 360, 60 + Math.random() * 30, 58 + Math.random() * 12),
    base: Math.random() < 0.35 ? '#000000' : hslToHex(h, 45, 3 + Math.random() * 5),
  };
}

export function ThemeStudio({ settings, onUpdateSettings }: { settings: AppSettings; onUpdateSettings: (p: Partial<AppSettings>) => void }) {
  const mine = settings.customThemes ?? [];
  const now = currentTheme(settings);
  const [draft, setDraft] = useState<CustomTheme | null>(null);
  const [glow, setGlow] = useState(() => localStorage.getItem('dodex_aurora_strength') || '1.15');
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const latest = useRef(settings);
  latest.current = settings;
  const isNew = !!draft && !mine.some((c) => c.id === draft.id);

  const start = () => {
    const from = currentTheme(latest.current);
    setNote('');
    setDraft({ id: `perso-${Date.now().toString(36)}`, name: 'Mon thème', accent: from.accent, secondary: from.secondary, base: from.bgBase, frames: !!from.frames });
  };

  useEffect(() => {
    const open = () => {
      if (!sessionStorage.getItem(NEW_THEME)) return;
      sessionStorage.removeItem(NEW_THEME);
      start();
    };
    open();
    window.addEventListener(NEW_THEME, open);
    return () => window.removeEventListener(NEW_THEME, open);
  }, []);

  // Toute l'app montre le brouillon ; rien n'est enregistré tant qu'on n'a pas cliqué sur Enregistrer.
  useEffect(() => {
    if (!draft) return;
    applyTheme(buildTheme(draft));
    return () => applyTheme(currentTheme(latest.current));
  }, [draft]);

  const edit = (p: Partial<CustomTheme>) => setDraft((d) => d && { ...d, ...p });
  const save = () => {
    if (!draft) return;
    const theme = { ...draft, name: draft.name.trim() || 'Mon thème' };
    const next = { ...pickTheme(buildTheme(theme)), customThemes: isNew ? [...mine, theme] : mine.map((c) => (c.id === theme.id ? theme : c)) };
    latest.current = { ...settings, ...next };
    onUpdateSettings(next);
    setDraft(null);
  };
  const remove = () => {
    if (!draft) return;
    const next = { customThemes: mine.filter((c) => c.id !== draft.id), ...(settings.themePreset === draft.id ? pickTheme(THEME_PRESETS[0]) : {}) };
    latest.current = { ...settings, ...next };
    onUpdateSettings(next);
    setDraft(null);
  };
  const paste = (text: string) => {
    setCode(text);
    const got = readThemeCode(text);
    if (got) { edit(got); setCode(''); setNote('Thème chargé : enregistre-le pour le garder.'); }
    else setNote(text.trim() ? 'Ce code n’est pas un thème DODEX.' : '');
  };

  const card = (t: ThemePreset) => {
    const custom = mine.find((c) => c.id === t.id);
    return (
      <div key={t.id} className="ts-card">
        <button type="button" aria-pressed={now.id === t.id && !draft} title={t.subtitle}
          onClick={() => { setDraft(null); onUpdateSettings(pickTheme(t)); }}
          style={{ ['--a' as string]: t.accent, ['--b' as string]: t.secondary, ['--f' as string]: t.bgBase, ['--p' as string]: t.bgElevated }}>
          <span className="ts-view" data-frames={t.frames || undefined}><i /><i /><b /></span>
          <strong>{t.name}</strong>
        </button>
        {custom && <button type="button" className="ts-edit" title="Modifier ce thème" onClick={() => { setNote(''); setDraft(custom); }}><Pencil size={12} /></button>}
      </div>
    );
  };

  const color = (key: 'accent' | 'secondary' | 'base', label: string, detail: string) => (
    <label className="ts-color">
      <input type="color" value={draft![key]} onChange={(e) => edit({ [key]: e.target.value })} />
      <span><strong>{label}</strong><small>{detail}</small></span>
    </label>
  );

  return (
    <section className="dofus-panel ts">
      <header>
        <h3>Thème</h3>
        <span>Lueur du fond</span>
        <div className="gl-sources" role="group" aria-label="Lueur du fond">
          {GLOWS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={glow === v} onClick={() => {
              setGlow(v);
              localStorage.setItem('dodex_aurora_strength', v);
              document.documentElement.style.setProperty('--kg-aurora-strength', v);
            }}>{label}</button>
          ))}
        </div>
      </header>

      <div className="ts-grid">
        {THEME_PRESETS.map(card)}
        {mine.map((c) => card(buildTheme(c)))}
        {mine.length < MAX_CUSTOM_THEMES && (
          <button type="button" className="ts-new" onClick={start}><Plus size={20} /><strong>Créer un thème</strong></button>
        )}
      </div>

      {draft && (
        <div className="ts-editor">
          <input type="text" className="dofus-input" aria-label="Nom du thème" maxLength={24} value={draft.name} onChange={(e) => edit({ name: e.target.value })} />
          <div className="ts-colors">
            {color('accent', 'Couleur principale', 'Boutons, sélection, cristaux')}
            {color('secondary', 'Deuxième couleur', 'Cadres et lueurs')}
            {color('base', 'Fond', 'Reste sombre pour lire les textes')}
          </div>
          <div className="ts-row">
            <label className="dodex-setting-row">
              <input type="checkbox" checked={draft.frames} onChange={(e) => edit({ frames: e.target.checked })} />
              <span>Cadres ouvragés</span>
            </label>
            <button type="button" className="dofus-btn" onClick={() => edit(randomColors())}><Shuffle size={13} /> Au hasard</button>
            <button type="button" className="dofus-btn" onClick={async () => {
              try { await navigator.clipboard.writeText(themeCode(draft)); setNote('Code copié : colle-le à un ami.'); }
              catch { setCode(themeCode(draft)); setNote('Copie impossible : le code est dans la case.'); }
            }}><Copy size={13} /> Copier le code</button>
            <input type="text" className="dofus-input" aria-label="Code de thème" placeholder="Coller un code…" value={code} onChange={(e) => paste(e.target.value)} />
          </div>
          <div className="ts-row">
            <small role="status">{note}</small>
            {!isNew && <button type="button" className="dofus-btn" onClick={remove}><Trash2 size={13} /> Supprimer</button>}
            <button type="button" className="dofus-btn" onClick={() => setDraft(null)}>Annuler</button>
            <button type="button" className="dofus-btn dofus-btn-primary" onClick={save}>Enregistrer</button>
          </div>
        </div>
      )}
    </section>
  );
}
