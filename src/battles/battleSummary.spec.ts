import { filterRecords, NO_LABELS } from './battleColumns';
import { lossPercentOf, summarise, winPercent } from './battleSummary';
import { makeRecord, makeUnit } from './testRecords';

describe('battle summary', () => {
  const sword = makeUnit({ start: 10, end: 8 });
  const archer = makeUnit({ slot: -2, name: 'Archer', unitClass: 'light_ranged', start: 10, end: 10 });
  const records = [
    makeRecord({
      id: 'a',
      player: [sword, archer],
      reviveCost: 5,
      rewards: [{ type: 'tournament_points', amount: 100 }],
    }),
    makeRecord({
      id: 'b',
      outcome: 'lost',
      tournament: { round: 3 },
      player: [makeUnit({ start: 10, end: 0 })],
      rewards: [{ type: 'tournament_points', amount: 50 }],
    }),
    makeRecord({
      id: 'c',
      kind: 'spire',
      tournament: undefined,
      spire: { pointId: 1, floor: 1 },
      wave: 2,
      totalWaves: 3,
      at: new Date(2026, 10, 21, 9, 0).getTime(),
    }),
  ];
  const summary = summarise(records, NO_LABELS);

  it('totals the fights and units', () => {
    expect(summary.total).toMatchObject({ fights: 3, won: 2, lost: 1, sent: 40, unitsLost: 12, reviveCost: 5 });
    expect(summary.total).toMatchObject({ enemyUnits: 60, enemyLost: 60 });
    expect(winPercent(summary.total)).toBe(66.7);
    expect(lossPercentOf(summary.total)).toBe(30);
    expect(summary.rewards).toEqual([
      { type: 'tournament_points', subType: undefined, label: 'Tournament points', amount: 150, fights: 2 },
    ]);
  });

  it('breaks the fights down', () => {
    expect(summary.byKind.map((g) => [g.label, g.tally.fights])).toEqual([
      ['Tournament', 2],
      ['Spire', 1],
    ]);
    expect(summary.byRound.map((g) => g.label)).toEqual(['Round 2', 'Round 3']);
    expect(summary.bySpireWave.map((g) => g.label)).toEqual(['Floor 1 · wave 2']);
    expect(summary.byDay.map((g) => g.label)).toEqual(['2026-11-21', '2026-11-20']);
    expect(summary.byEnemyClass.map((g) => [g.label, g.tally.fights])).toEqual([['Heavy ranged', 3]]);
  });

  it('counts only the troop type itself per troop type', () => {
    const sword = summary.byTroopType.find((g) => g.label === 'Sword Dancer')!;
    expect(sword.tally).toMatchObject({ fights: 3, won: 2, sent: 30, unitsLost: 12 });
    const archers = summary.byTroopType.find((g) => g.label === 'Archer')!;
    expect(archers.tally).toMatchObject({ fights: 1, sent: 10, unitsLost: 0 });
  });

  it('gives each group the filters that pick out its fights', () => {
    for (const group of [...summary.byRound, ...summary.bySpireWave, ...summary.byDay, ...summary.byTroopType]) {
      expect(filterRecords(records, group.filters!, NO_LABELS)).toHaveLength(group.tally.fights);
    }
  });
});
