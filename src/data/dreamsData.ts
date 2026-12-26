import data from './dreams.json';

export type DreamElement = 'Terre' | 'Feu' | 'Eau' | 'Air' | 'Neutre';

export interface DreamBoss {
  id: number;
  name: string;
  level: number;
  hp: number;
  img: string;
  /** Résistances en %, négatif = faiblesse. */
  res: Record<DreamElement, number>;
}

export interface DreamModifier {
  name: string;
  tier: 'Rêve' | 'Paradoxe' | 'Cauchemar';
  /** Texte officiel du jeu, quand il existe. */
  text?: string;
  /** Sinon, effets lus dans les données : ni la cible ni le déclencheur ne sont connus. */
  effects?: string[];
}

/** Lus sur DofusDB par scripts/build-dreams.cjs. Ne pas modifier dreams.json à la main. */
export const DREAM_BOSSES = data.bosses as DreamBoss[];
export const DREAM_MODIFIERS = data.modifiers as DreamModifier[];

/** Résistances d'invulnérabilité : le boss ne prend rien tant que sa mécanique n'est pas faite. */
export const isLocked = (boss: DreamBoss) => Object.values(boss.res).every((r) => r >= 100);

/** Avis général d'achat, pas une donnée du jeu. */
export const DREAM_BONUS_PRIORITIES: Record<'distance' | 'melee' | 'tank', { stat: string; priority: string; why: string }[]> = {
  distance: [
    { stat: 'Dommages Finaux / Puissance', priority: 'S+ Priorité #1', why: 'Permet de one-turn les monstres clés avant qu’ils ne traversent la map.' },
    { stat: 'Vitalité & Boucliers', priority: 'A — Indispensable 300+', why: 'Absorbe les sorts à portée globale et les poisons inévitables.' },
    { stat: 'Coups Critiques / Do Crit', priority: 'A — Scaling énorme', why: 'Synergise directement avec les stuffs Multi Do Crit 200.' },
    { stat: 'Retrait PM / Portée', priority: 'B — Confort', why: 'Sécurise totalement les salles contre les monstres mêlée.' },
  ],
  melee: [
    { stat: 'Vitalité & Résistances %', priority: 'S+ Priorité #1', why: 'Essentiel pour survivre au contact passé l’étage 270+.' },
    { stat: 'Dommages Mêlée / Puissance', priority: 'S — Burst', why: 'Raccourcit les combats et limite l’érosion subie.' },
    { stat: 'Vol de Vie / Soins', priority: 'A — Sustain', why: 'Permet d’enchaîner les salles sans dépendre d’un soigneur pur.' },
    { stat: 'Tacle / Esquive PM', priority: 'B — Contrôle', why: 'Verrouille les boss mobiles sur la case voulue.' },
  ],
  tank: [
    { stat: 'Vitalité % & Résistances', priority: 'S+ Priorité #1', why: 'Tu es le pilier qui absorbe 80 % des coups en étage élevé.' },
    { stat: 'Tacle & Esquive PA/PM', priority: 'S — Verrouillage', why: 'Empêche les boss de s’échapper vers tes DPS distance.' },
    { stat: 'Points de Mouvement (PM)', priority: 'A — Placement', why: 'Donne l’amplitude nécessaire pour placer 2 à 3 monstres par tour.' },
    { stat: 'Boucliers début de tour', priority: 'A — Anti-érosion', why: 'Protège tes PV max sur les longs combats de boss.' },
  ],
};
