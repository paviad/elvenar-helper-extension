import { Quest } from '../model/quest';
import { FaQuest } from './Accounts';

/**
 * Folds the quests the game sent into the badge quests already known, keyed by the badge each one
 * rewards.
 *
 * The city load sends every quest; later updates may send only the ones that changed, so a badge
 * that is not mentioned keeps what it had. `id` is the order the quests first arrived in, which is
 * the order the badges are listed in, so a known badge keeps its own and a new one goes last.
 */
export function mergeFaQuests(known: Record<string, FaQuest>, quests: Quest[]): Record<string, FaQuest> {
  const merged = { ...known };
  let nextId = Object.values(known).reduce((max, quest) => Math.max(max, quest.id + 1), 0);

  for (const quest of quests) {
    if (!(quest.rewards?.length > 0 && quest.successConditions?.length > 0)) {
      continue;
    }
    const badge = quest.rewards[0].iconType;
    const condition = quest.successConditions[0];
    merged[badge] = {
      id: merged[badge]?.id ?? nextId++,
      badge,
      maxProgress: condition.maxProgress,
      currentProgress: Number(condition.totalProgress) || 0,
    };
  }

  return merged;
}
