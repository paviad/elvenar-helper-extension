import { withCreditedPoints, withKindFromRewards } from './battleCapture';
import { readBattleLogMonths, readBattleMonths } from './battleLogStore';
import { BattleRecord } from './battleRecord';

/**
 * How many months the page reads unless asked for all: the latest three with fights in them, which
 * are the current one and the two before it for anyone who fights every month. A heavy player's
 * log grows by a month's worth of fights every month, and reading all of it at once would slow the
 * page long before it took much room.
 */
export const RECENT_MONTHS = 3;

export interface BattleLogView {
  /** The fights read, oldest first. */
  records: BattleRecord[];
  /** Every month the log has, as `YYYY-MM`, oldest first. */
  months: string[];
  /** The months read, oldest first: the latest ones, or all of them. */
  shown: string[];
}

/** An account's log as the page shows it: its latest months, or all of them when asked. */
export const readBattleLogView = async (accountId: string, all: boolean): Promise<BattleLogView> => {
  const months = await readBattleLogMonths(accountId);
  // The log lists only months with fights in them, so the latest of them always have fights to show.
  const shown = all ? months : months.slice(-RECENT_MONTHS);
  const records = await readBattleMonths(accountId, shown);
  // Fights recorded before the payment could correct their kind are corrected as they are read, and
  // surrenders recorded before they were left out of the log are not shown.
  return {
    records: records.filter((r) => r.outcome !== 'surrendered').map((r) => withCreditedPoints(withKindFromRewards(r))),
    months,
    shown,
  };
};
