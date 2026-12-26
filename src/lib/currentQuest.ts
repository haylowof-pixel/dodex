import { DOFUS_ROADMAPS } from '../data/roadmaps';
import { PROGRESSION_GUIDES } from '../data/progressionGuides';
import { QUEST_PLACES } from '../data/questPlaces';
import type { ActiveGuideFocus, CharacterProfile, CurrentQuest } from '../types/dofus';

export interface GuideQuest extends CurrentQuest {
  level: number;
  guideName: string;
  iconUrl: string;
}

/** Toutes les quêtes des guides de l'app, dans l'ordre des guides. */
export const GUIDE_QUESTS: GuideQuest[] = [...DOFUS_ROADMAPS, ...PROGRESSION_GUIDES].flatMap((g) =>
  g.phases.flatMap((p) => p.quests.map((q) => ({
    id: q.dofusdbId, name: QUEST_PLACES[q.dofusdbId]?.name ?? q.name, roadmapId: g.id, level: q.level, guideName: g.name, iconUrl: g.iconUrl,
  }))),
);

export interface QuestAdvice { quest: GuideQuest; why: string }

/**
 * Quêtes conseillées : la prochaine quête de chaque guide, si elle est à la portée du personnage.
 * Un guide déjà commencé passe avant un guide neuf, puis la quête la plus proche du niveau du personnage.
 */
export function recommendQuests(profile: CharacterProfile, limit = 3): QuestAdvice[] {
  const done = new Set(profile.completedQuestIds);
  const seen = new Set<number>();
  return [...DOFUS_ROADMAPS, ...PROGRESSION_GUIDES]
    .flatMap((g) => {
      const quests = GUIDE_QUESTS.filter((q) => q.roadmapId === g.id);
      const next = quests.find((q) => !done.has(q.id));
      if (!next || next.level > profile.level) return [];
      const count = quests.filter((q) => done.has(q.id)).length;
      return [{ next, count, total: quests.length }];
    })
    .sort((a, b) => Number(b.count > 0) - Number(a.count > 0) || b.next.level - a.next.level || b.count / b.total - a.count / a.total)
    .filter(({ next }) => !seen.has(next.id) && seen.add(next.id))
    .slice(0, limit)
    .map(({ next, count, total }) => ({
      quest: next,
      why: `Niv. ${next.level} · ${next.guideName} · ${count ? `${count}/${total} déjà faites` : 'à commencer'}`,
    }));
}

/** La quête en cours, ou rien si aucune n'est choisie ou si elle est terminée. */
export function activeQuestOf(profile: CharacterProfile): CurrentQuest | null {
  const quest = profile.currentQuest;
  return quest && !profile.completedQuestIds.includes(quest.id) ? quest : null;
}

/** Guide à ouvrir (HUD, page Guides) pour travailler sur cette quête. */
export function focusOfQuest(quest: CurrentQuest): ActiveGuideFocus | null {
  if (quest.roadmapId) return { kind: 'roadmap', roadmapId: quest.roadmapId, questId: quest.id };
  if (quest.categoryId) return { kind: 'category', categoryId: quest.categoryId, categoryName: quest.categoryName || 'Quêtes', questId: quest.id };
  return null;
}

/** Quête visée par le guide suivi (par exemple quand le HUD passe à la suivante). */
export function questOfFocus(focus: ActiveGuideFocus): CurrentQuest | null {
  if (focus.kind === 'custom' || !focus.questId) return null;
  const local = GUIDE_QUESTS.find((q) => q.id === focus.questId && (focus.kind !== 'roadmap' || q.roadmapId === focus.roadmapId));
  return {
    id: focus.questId,
    name: local?.name ?? '',
    ...(focus.kind === 'roadmap' ? { roadmapId: focus.roadmapId } : { categoryId: focus.categoryId, categoryName: focus.categoryName }),
  };
}
