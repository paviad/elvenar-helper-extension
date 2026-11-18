import { Quest } from '../model/quest';
import { mergeFaQuests } from './mergeFaQuests';

const quest = (badge: string, maxProgress: number, totalProgress?: number): Quest =>
  ({
    rewards: [{ iconType: badge }],
    successConditions: [{ maxProgress, totalProgress }],
  }) as unknown as Quest;

describe('mergeFaQuests', () => {
  it('numbers the quests of a city load in the order they arrive', () => {
    const merged = mergeFaQuests({}, [quest('badge_brewery', 25, 95), quest('badge_carpenters', 10)]);

    expect(merged).toEqual({
      badge_brewery: { id: 0, badge: 'badge_brewery', maxProgress: 25, currentProgress: 95 },
      badge_carpenters: { id: 1, badge: 'badge_carpenters', maxProgress: 10, currentProgress: 0 },
    });
  });

  it('takes the new progress of a badge it knows and keeps its place', () => {
    const known = mergeFaQuests({}, [quest('badge_brewery', 25, 95), quest('badge_carpenters', 10, 4)]);

    const merged = mergeFaQuests(known, [quest('badge_carpenters', 10, 5), quest('badge_brewery', 25, 11)]);

    expect(merged.badge_brewery).toEqual({ id: 0, badge: 'badge_brewery', maxProgress: 25, currentProgress: 11 });
    expect(merged.badge_carpenters).toEqual({ id: 1, badge: 'badge_carpenters', maxProgress: 10, currentProgress: 5 });
  });

  it('leaves a badge the update does not mention as it was', () => {
    const known = mergeFaQuests({}, [quest('badge_brewery', 25, 20), quest('badge_carpenters', 10, 4)]);

    const merged = mergeFaQuests(known, [quest('badge_brewery', 25, 6)]);

    expect(merged.badge_carpenters).toEqual(known.badge_carpenters);
    expect(known.badge_brewery.currentProgress).toBe(20);
  });

  it('puts a badge it has not seen after the ones it has', () => {
    const known = mergeFaQuests({}, [quest('badge_brewery', 25), quest('badge_carpenters', 10)]);

    expect(mergeFaQuests(known, [quest('witch_hat', 2, 1)]).witch_hat.id).toBe(2);
  });

  it('skips a quest with no reward or nothing to do', () => {
    const noReward = { rewards: [], successConditions: [{ maxProgress: 1 }] } as unknown as Quest;
    const noCondition = { rewards: [{ iconType: 'money_sack' }], successConditions: [] } as unknown as Quest;

    expect(mergeFaQuests({}, [noReward, noCondition])).toEqual({});
  });
});
