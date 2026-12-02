import { getFromStorage, getManyFromStorage, removeFromStorage, saveManyToStorage } from '../chrome/storage';
import { smartCompress, smartDecompress } from '../util/compression';
import { BattleRecord } from './battleRecord';

/*
 * The log grows with every fight, so it is kept out of the account, which every context re-reads
 * whole. It is split by the month a fight was fought in: adding a fight rewrites only its month.
 * The index key lists the months there are, so the log can be read without listing all of storage.
 */

/** The months an account's log has, as `YYYY-MM`, oldest first. */
export const battleLogIndexKey = (accountId: string) => `battleLog_${accountId}`;
export const battleLogMonthKey = (accountId: string, month: string) => `battleLog_${accountId}_${month}`;

export const monthOf = (at: number) => {
  const date = new Date(at);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
};

const readIndex = async (accountId: string): Promise<string[]> => {
  const json = await getFromStorage(battleLogIndexKey(accountId));
  return json ? (JSON.parse(json) as string[]) : [];
};

const readMonths = async (accountId: string, months: string[]): Promise<Record<string, BattleRecord[]>> => {
  if (!months.length) {
    return {};
  }
  const stored = await getManyFromStorage(months.map((month) => battleLogMonthKey(accountId, month)));
  const result: Record<string, BattleRecord[]> = {};
  for (const month of months) {
    const raw = stored[battleLogMonthKey(accountId, month)];
    const json = raw ? await smartDecompress(raw) : undefined;
    result[month] = json ? (JSON.parse(json) as BattleRecord[]) : [];
  }
  return result;
};

/** The months an account's log has, as `YYYY-MM`, oldest first. */
export const readBattleLogMonths = readIndex;

/** The fights of the months given, oldest first. */
export const readBattleMonths = async (accountId: string, months: string[]): Promise<BattleRecord[]> => {
  const byMonth = await readMonths(accountId, months);
  return months.flatMap((month) => byMonth[month]).sort((a, b) => a.at - b.at);
};

/** Every fight in an account's log, oldest first. */
export const readBattleLog = async (accountId: string): Promise<BattleRecord[]> =>
  readBattleMonths(accountId, await readIndex(accountId));

/**
 * Adds fights to the log, or replaces the ones already in it with the same id (a record is
 * completed later, when the game pays a fight played on the battle screen).
 */
export const putBattles = async (accountId: string, records: BattleRecord[]) => {
  if (!records.length) {
    return;
  }
  const index = await readIndex(accountId);
  const touched = [...new Set(records.map((r) => monthOf(r.at)))];
  const byMonth = await readMonths(
    accountId,
    touched.filter((m) => index.includes(m)),
  );
  for (const record of records) {
    const month = monthOf(record.at);
    const list = (byMonth[month] ??= []);
    const at = list.findIndex((r) => r.id === record.id);
    if (at >= 0) {
      list[at] = record;
    } else {
      list.push(record);
    }
  }
  const nextIndex = [...new Set([...index, ...touched])].sort();
  const writes: Record<string, string> = { [battleLogIndexKey(accountId)]: JSON.stringify(nextIndex) };
  for (const month of touched) {
    writes[battleLogMonthKey(accountId, month)] = await smartCompress(JSON.stringify(byMonth[month]));
  }
  await saveManyToStorage(writes);
};

/** The latest fights of the log, newest last, read from the newest months only. */
export const readRecentBattles = async (accountId: string, months = 1): Promise<BattleRecord[]> => {
  const index = await readIndex(accountId);
  const recent = index.slice(-months);
  const byMonth = await readMonths(accountId, recent);
  return recent.flatMap((month) => byMonth[month]).sort((a, b) => a.at - b.at);
};

export const removeBattleLog = async (accountId: string) => {
  const months = await readIndex(accountId);
  await removeFromStorage([
    battleLogIndexKey(accountId),
    ...months.map((month) => battleLogMonthKey(accountId, month)),
  ]);
};
