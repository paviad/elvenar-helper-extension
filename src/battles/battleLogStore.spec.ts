import { clearStorage, stored } from '../testing/fakeStorage';
import {
  battleLogIndexKey,
  battleLogMonthKey,
  putBattles,
  readBattleLog,
  readRecentBattles,
  removeBattleLog,
} from './battleLogStore';
import { BattleRecord } from './battleRecord';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('../chrome/storage', () => require('../testing/fakeStorage').storageModule);

const record = (id: string, at: string): BattleRecord => ({
  id,
  battleId: Number(id),
  at: Date.parse(at),
  kind: 'worldMap',
  mode: 'instant',
  outcome: 'won',
  wave: 1,
  totalWaves: 1,
  player: [],
  enemy: [],
  boosts: [],
});

beforeEach(clearStorage);

it('keeps each month apart and reads them back in order', async () => {
  await putBattles('a', [record('2', '2026-11-30T10:00:00Z'), record('1', '2026-10-31T23:00:00Z')]);
  await putBattles('a', [record('3', '2026-11-30T11:00:00Z')]);

  expect(JSON.parse(stored[battleLogIndexKey('a')]!)).toEqual(['2026-10', '2026-11']);
  expect(stored[battleLogMonthKey('a', '2026-10')]).toBeDefined();
  expect((await readBattleLog('a')).map((r) => r.id)).toEqual(['1', '2', '3']);
  expect((await readRecentBattles('a')).map((r) => r.id)).toEqual(['2', '3']);
});

it('replaces a record put again', async () => {
  await putBattles('a', [record('1', '2026-11-01T00:00:00Z')]);
  await putBattles('a', [{ ...record('1', '2026-11-01T00:00:00Z'), rewards: [{ type: 'money', amount: 5 }] }]);
  const log = await readBattleLog('a');
  expect(log).toHaveLength(1);
  expect(log[0].rewards).toEqual([{ type: 'money', amount: 5 }]);
});

it('removes every month of an account, and nobody else’s', async () => {
  await putBattles('a', [record('1', '2026-10-01T00:00:00Z'), record('2', '2026-11-01T00:00:00Z')]);
  await putBattles('b', [record('3', '2026-11-01T00:00:00Z')]);
  await removeBattleLog('a');
  expect(Object.keys(stored).filter((k) => k.startsWith('battleLog_a'))).toEqual([]);
  expect(await readBattleLog('b')).toHaveLength(1);
});
