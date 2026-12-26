import places from './questPlaces.json';
import type { DofusRoadmap } from '../types/dofus';

export interface QuestPlace { x: number; y: number; name: string; detail: string }

/** Nom et lieux réels des quêtes des guides (généré par scripts/build-quest-places.cjs depuis DofusDB). */
export const QUEST_PLACES = places as Record<string, { name: string; places: QuestPlace[] } | undefined>;

/**
 * Garde seulement les coordonnées des guides confirmées par le jeu (à une case près).
 * Si une quête n'en a plus aucune, sa première étape reçoit le vrai lieu de départ.
 */
export function withRealCoords(guides: DofusRoadmap[]): DofusRoadmap[] {
  return guides.map((g) => ({
    ...g,
    phases: g.phases.map((p) => ({
      ...p,
      quests: p.quests.map((q) => {
        const real = QUEST_PLACES[q.dofusdbId]?.places ?? [];
        if (!real.length) return q;
        const steps = q.steps.map((s) => ({
          ...s,
          coords: s.coords?.filter((c) => real.some((r) => Math.abs(r.x - c.x) + Math.abs(r.y - c.y) <= 1)),
        }));
        if (steps.length && !steps.some((s) => s.coords?.length)) {
          steps[0] = { ...steps[0], coords: [{ x: real[0].x, y: real[0].y, label: real[0].detail }] };
        }
        return { ...q, steps };
      }),
    })),
  }));
}
