import computed from './computedStuffs.json';

export type EquipmentSlot =
  | 'Coiffe'
  | 'Cape'
  | 'Amulette'
  | 'Anneau 1'
  | 'Anneau 2'
  | 'Ceinture'
  | 'Bottes'
  | 'Arme'
  | 'Bouclier'
  | 'Familier';

export const SLOT_TYPE_IDS: Record<EquipmentSlot, number[]> = {
  Amulette: [1],
  Bouclier: [82],
  'Anneau 1': [9],
  'Anneau 2': [9],
  Ceinture: [10],
  Bottes: [11],
  Coiffe: [16],
  Arme: [2, 3, 4, 5, 6, 7, 8, 19, 20, 21, 22, 114, 271],
  Cape: [17],
  Familier: [18, 121, 331, 332, 333],
};

export type ExoKey =
  | ''
  | 'PA'
  | 'PM'
  | 'PO'
  | 'Crit'
  | 'Do Sort'
  | 'Do Dist'
  | 'Do Mêlée'
  | 'Rés'
  | 'Vita';

export interface ExoSpec {
  key: Exclude<ExoKey, ''>;
  shortLabel: string;
  label: string;
  color: string;
  textColor: string;
  statEffects: Record<number, number>; // DofusDB characteristicId -> bonus value
}

export const EXO_SPECS: ExoSpec[] = [
  { key: 'PA', shortLabel: 'PA', label: 'Exo +1 PA', color: '#3b82f6', textColor: '#eff6ff', statEffects: { 1: 1 } },
  { key: 'PM', shortLabel: 'PM', label: 'Exo +1 PM', color: '#22c55e', textColor: '#052e16', statEffects: { 23: 1 } },
  { key: 'PO', shortLabel: 'PO', label: 'Exo +1 PO', color: '#eab308', textColor: '#1c1917', statEffects: { 19: 1 } },
  { key: 'Crit', shortLabel: 'Crit', label: 'Exo +2% Crit', color: '#ec4899', textColor: '#fdf2f8', statEffects: { 18: 2 } },
  { key: 'Do Sort', shortLabel: '%Sort', label: 'Exo +3% Do Sort', color: '#a855f7', textColor: '#faf5ff', statEffects: { 123: 3 } },
  { key: 'Do Dist', shortLabel: '%Dist', label: 'Exo +3% Do Dist', color: '#06b6d4', textColor: '#083344', statEffects: { 120: 3 } },
  { key: 'Do Mêlée', shortLabel: '%Mêlée', label: 'Exo +3% Do Mêlée', color: '#f97316', textColor: '#1c0a00', statEffects: { 125: 3 } },
  { key: 'Rés', shortLabel: '%Rés', label: 'Exo +2% Rés All', color: '#14b8a6', textColor: '#042f2e', statEffects: { 33: 2, 34: 2, 35: 2, 36: 2, 37: 2 } },
  { key: 'Vita', shortLabel: '+Vit', label: 'Over +80 Vitalité', color: '#ef4444', textColor: '#fef2f2', statEffects: { 11: 80 } },
];

export function getExoSpec(exo?: string): ExoSpec | undefined {
  if (!exo) return undefined;
  const clean = exo.trim();
  const direct = EXO_SPECS.find((e) => e.key.toLowerCase() === clean.toLowerCase() || e.shortLabel.toLowerCase() === clean.toLowerCase());
  if (direct) return direct;
  // « PA/PM » : un Gelano donne déjà son PA, l'exo ajouté est le PM.
  if (clean === 'PA/PM') return EXO_SPECS[1];
  if (clean.includes('PA')) return EXO_SPECS[0];
  if (clean.includes('PM')) return EXO_SPECS[1];
  return undefined;
}

export interface StuffItem {
  slot: EquipmentSlot;
  dofusdbId: number;
  name: string;
  level: number;
  iconUrl: string;
  exo?: string;
}

export interface DofusSlotItem {
  dofusdbId: number;
  name: string;
  iconUrl: string;
}

export interface MetaStuff {
  id: string;
  name: string;
  tagline: string;
  /** Niveau du personnage : le stuff est calculé et portable à ce niveau. */
  levelBracket: number;
  element: 'Terre' | 'Feu' | 'Eau' | 'Air' | 'Multi' | 'Tank';
  budget: 'Sans Dofus' | 'Avec Dofus';
  items: StuffItem[];
  dofusSlots: DofusSlotItem[];
}

/**
 * Stuffs calculés depuis les objets réels du jeu par scripts/build-stuffs.cjs. Ne pas les modifier à la main :
 * relancer le script après une mise à jour du jeu.
 */
export const META_STUFFS = computed as MetaStuff[];

export const STUFF_METHOD =
  "Calculé sur tous les objets du jeu (données DofusDB) : le meilleur mélange dégâts par tour, vie, résistances, PM et portée trouvé pour ce niveau, bonus de panoplie et conditions compris. Jets maximum, caractéristiques parcheminées à 100, sans exo. Le calcul ne connaît ni les sorts de ta classe, ni les prix, ni l'avis des joueurs.";

/** Niveau nécessaire pour porter tout l'équipement. */
export function requiredLevel(stuff: MetaStuff): number {
  return stuff.levelBracket;
}

export interface NoDofusVariant {
  items: StuffItem[];
  dofusSlots: DofusSlotItem[];
  swappedSlots: Set<EquipmentSlot>;
}

/** Le même niveau et le même élément, calculés avec des trophées à la place des Dofus. */
export function noDofusVariant(stuff: MetaStuff): NoDofusVariant {
  const other = META_STUFFS.find((s) => s.budget === 'Sans Dofus' && s.element === stuff.element && s.levelBracket === stuff.levelBracket) ?? stuff;
  const own = new Map(stuff.items.map((it) => [it.slot, it.dofusdbId]));
  return {
    items: other.items,
    dofusSlots: other.dofusSlots,
    swappedSlots: new Set(other.items.filter((it) => own.get(it.slot) !== it.dofusdbId).map((it) => it.slot)),
  };
}
