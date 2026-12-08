import { clearStorage } from '../testing/fakeStorage';
import { putBattles } from './battleLogStore';
import { readBattleLogView, RECENT_MONTHS } from './battleLogView';
import { makeRecord } from './testRecords';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('../chrome/storage', () => require('../testing/fakeStorage').storageModule);

const fightIn = (month: string, day = '15') =>
  makeRecord({
    id: `${month}-${day}`,
    kind: 'worldMap',
    tournament: undefined,
    at: Date.parse(`${month}-${day}T12:00:00Z`),
  });

beforeEach(clearStorage);

it('reads the latest months unless asked for all', async () => {
  const months = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  await putBattles(
    'a',
    months.map((m) => fightIn(m)),
  );

  const recent = await readBattleLogView('a', false);
  expect(RECENT_MONTHS).toBe(3);
  expect(recent.months).toEqual(months);
  expect(recent.shown).toEqual(['2026-09', '2026-10', '2026-11']);
  expect(recent.records.map((r) => r.id)).toEqual(['2026-09-15', '2026-10-15', '2026-11-15']);

  const all = await readBattleLogView('a', true);
  expect(all.shown).toEqual(months);
  expect(all.records).toHaveLength(5);
});

it('reads the latest months with fights, however long ago', async () => {
  await putBattles(
    'a',
    ['2024-01', '2025-02', '2025-03', '2025-04'].map((m) => fightIn(m)),
  );
  const view = await readBattleLogView('a', false);
  expect(view.shown).toEqual(['2025-02', '2025-03', '2025-04']);
  expect(view.records).toHaveLength(3);
});

it('leaves out surrenders recorded before they were left out of the log', async () => {
  await putBattles('a', [fightIn('2026-11', '14'), { ...fightIn('2026-11', '15'), outcome: 'surrendered' }]);
  const view = await readBattleLogView('a', false);
  expect(view.records.map((r) => r.id)).toEqual(['2026-11-14']);
});

it('counts only the round points of fights recorded with both in their reward', async () => {
  await putBattles('a', [
    {
      ...fightIn('2026-12', '08'),
      kind: 'tournament',
      tournament: { round: 1, encounterPoints: 31, provincePoints: 47 },
      rewards: [
        { type: 'tournamentPoints', amount: 78 },
        { type: 'knowledge_points', amount: 1 },
      ],
    },
  ]);
  const [record] = (await readBattleLogView('a', false)).records;
  expect(record.rewards).toEqual([
    { type: 'tournamentPoints', amount: 47 },
    { type: 'knowledge_points', amount: 1 },
  ]);
});

it('reads an empty log as empty', async () => {
  expect(await readBattleLogView('nobody', false)).toEqual({ records: [], months: [], shown: [] });
});
