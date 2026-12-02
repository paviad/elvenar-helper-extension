import {
  circumstanceParts,
  circumstanceText,
  columnByKey,
  filterRecords,
  formatCell,
  LabelContext,
  rewardLabel,
  sortRecords,
  toCsv,
  valuesPresent,
} from './battleColumns';
import { HEALTH, STRENGTH } from './battleRecord';
import { makeRecord, makeUnit } from './testRecords';

const labels: LabelContext = { goodsNames: { planks: 'Planks' }, buildingNames: { B_Humans_AW1: 'Needles' } };
const value = (key: string, record = makeRecord()) => columnByKey(key)!.value(record, labels);

describe('battle columns', () => {
  it('writes where each kind of fight was', () => {
    expect(circumstanceText(makeRecord({ tournament: { province: 12, round: 3 } }))).toBe('Province 12 · round 3');
    expect(
      circumstanceText(
        makeRecord({ kind: 'spire', tournament: undefined, spire: { pointId: 7, floor: 2 }, wave: 2, totalWaves: 3 }),
      ),
    ).toBe('Floor 2 · point 7 · wave 2/3');
    expect(
      circumstanceText(makeRecord({ kind: 'worldMap', tournament: undefined, r: -3, q: 5, encounterIndex: 4 })),
    ).toBe('World map −3,5 · encounter 4');
  });

  it('gives the place apart from the rest, for the table to put on two lines', () => {
    expect(
      circumstanceParts(
        makeRecord({ kind: 'spire', tournament: undefined, spire: { pointId: 7, floor: 2 }, wave: 2, totalWaves: 3 }),
      ),
    ).toEqual(['Floor 2', 'point 7', 'wave 2/3']);
    expect(circumstanceParts(makeRecord({ tournament: {} }))).toEqual(['Tournament']);
  });

  it('counts the units and the loss', () => {
    const record = makeRecord({
      player: [makeUnit({ start: 10, end: 6, healed: 2 }), makeUnit({ slot: -2, start: 10, end: 10 })],
    });
    expect(value('sent', record)).toBe(20);
    expect(value('killed', record)).toBe(6);
    expect(value('healed', record)).toBe(2);
    expect(value('lost', record)).toBe(4);
    expect(value('lossPercent', record)).toBe(20);
  });

  it("counts the enemy's units and losses", () => {
    const record = makeRecord({
      enemy: [makeUnit({ slot: -6, start: 20, end: 5 }), makeUnit({ slot: -7, start: 20, end: 0 })],
    });
    expect(value('enemyUnits', record)).toBe(40);
    expect(value('enemyKilled', record)).toBe(35);
    expect(value('enemyLossPercent', record)).toBe(87.5);
  });

  it('takes the biggest listed and observed boosts over the units', () => {
    const record = makeRecord({
      player: [
        makeUnit({ unitTypeId: 'a', hitpoints: 136, baseHitpoints: 100 }),
        makeUnit({ unitTypeId: 'b', hitpoints: 150, baseHitpoints: 100 }),
      ],
      boosts: [
        { source: 'ancient_wonder', effectId: 1, action: STRENGTH, value: 0.25, origin: 'B_Humans_AW1' },
        { source: 'potion', effectId: 2, action: STRENGTH, value: 0.1, appliesTo: ['b'], name: 'Potion' },
        { source: 'ancient_wonder', effectId: 3, action: HEALTH, value: 0.2 },
      ],
    });
    expect(value('attackBoost', record)).toBe(35);
    expect(value('hpBoost', record)).toBe(20);
    expect(value('observedHp', record)).toBe(50);
    expect(value('boosts', record)).toEqual(['Needles', 'Potion', 'Increase troops health']);
    expect(formatCell(columnByKey('attackBoost')!, record, labels)).toBe('+35%');
  });

  it('filters by text, values, all values and ranges', () => {
    const a = makeRecord({ id: 'a', tournament: { province: 1, round: 1 } });
    const b = makeRecord({
      id: 'b',
      kind: 'spire',
      tournament: undefined,
      spire: { pointId: 1, floor: 2 },
      player: [makeUnit(), makeUnit({ name: 'Archer' })],
    });
    const records = [a, b];
    expect(filterRecords(records, { circumstance: { type: 'text', text: 'floor 2' } }, labels)).toEqual([b]);
    expect(filterRecords(records, { kind: { type: 'values', values: ['Tournament'] } }, labels)).toEqual([a]);
    expect(
      filterRecords(records, { troopTypes: { type: 'values', values: ['Sword Dancer', 'Archer'] } }, labels),
    ).toEqual([a, b]);
    expect(
      filterRecords(records, { troopTypes: { type: 'values', values: ['Sword Dancer', 'Archer'], all: true } }, labels),
    ).toEqual([b]);
    // A fight without a spire floor does not pass a floor range.
    expect(filterRecords(records, { floor: { type: 'range', min: 1 } }, labels)).toEqual([b]);
    expect(filterRecords(records, { floor: { type: 'range' } }, labels)).toEqual(records);
  });

  it('lists the values present with counts, in natural order', () => {
    const records = [
      makeRecord({ player: [makeUnit({ level: 10 })] }),
      makeRecord({ player: [makeUnit({ level: 2 }), makeUnit({ level: 10 })] }),
    ];
    expect(valuesPresent(records, columnByKey('troopLevels')!, labels)).toEqual([
      { value: '2', count: 1 },
      { value: '10', count: 2 },
    ]);
  });

  it('sorts with missing values last and ties by date', () => {
    const early = makeRecord({ id: 'early', at: 1, tournament: { round: 2 } });
    const late = makeRecord({ id: 'late', at: 2, tournament: { round: 2 } });
    const none = makeRecord({ id: 'none', at: 3, tournament: {} });
    const first = makeRecord({ id: 'first', at: 4, tournament: { round: 1 } });
    const ids = (asc: boolean) => sortRecords([none, late, first, early], 'round', asc, labels).map((r) => r.id);
    expect(ids(true)).toEqual(['first', 'early', 'late', 'none']);
    expect(ids(false)).toEqual(['late', 'early', 'first', 'none']);
  });

  it('writes losses without a sign and boosts with one', () => {
    const record = makeRecord({
      player: [makeUnit({ start: 10, end: 6 })],
      enemy: [makeUnit({ slot: -6, start: 20, end: 0 })],
    });
    expect(formatCell(columnByKey('lossPercent')!, record, labels)).toBe('40%');
    expect(formatCell(columnByKey('enemyLossPercent')!, record, labels)).toBe('100%');
  });

  it('names rewards plainly', () => {
    expect(rewardLabel(labels, { type: 'ranking', subType: 'global' })).toBe('Ranking points');
    expect(rewardLabel(labels, { type: 'good', subType: 'planks' })).toBe('Good: Planks');
  });

  it('writes a CSV line per fight', () => {
    const record = makeRecord({ rewards: [{ type: 'tournament_points', amount: 1200 }] });
    const csv = toCsv([record], labels, [columnByKey('circumstance')!, columnByKey('sent')!, columnByKey('rewards')!]);
    expect(csv).toBe(
      `Where,Units sent,Rewards\r\nProvince 3 · round 2,10,"${(1200).toLocaleString()} Tournament points"\r\n`,
    );
  });
});
