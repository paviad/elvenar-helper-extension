import {
  battlesText,
  boostText,
  compactNumber,
  effectLabel,
  exchangeRatio,
  formatExchangeRatio,
  groupBoosts,
  groupUnits,
  percentText,
  survivalParts,
} from './battleFormat';
import { HEALTH, STRENGTH } from './battleRecord';
import { makeUnit } from './testRecords';

describe('battle log formatting', () => {
  it('counts battles in the singular and plural', () => {
    expect(battlesText(1)).toBe('1 battle');
    expect(battlesText(0)).toBe('0 battles');
    expect(battlesText(12)).toBe('12 battles');
  });

  it('compacts big figures to three digits', () => {
    expect(compactNumber(9999)).toBe((9999).toLocaleString());
    expect(compactNumber(10_000)).toBe('10K');
    expect(compactNumber(21_740)).toBe('21.7K');
    expect(compactNumber(215_400)).toBe('215K');
    expect(compactNumber(1_300_000)).toBe('1.3M');
    expect(compactNumber(999_960)).toBe('1M');
    expect(compactNumber(2_500_000_000)).toBe('2.5B');
    expect(compactNumber(-21_740)).toBe('-21.7K');
  });

  it('writes the exchange ratio', () => {
    expect(exchangeRatio(516, 10)).toBeCloseTo(51.6);
    expect(formatExchangeRatio(exchangeRatio(516, 10))).toBe('51.6 : 1');
    expect(formatExchangeRatio(exchangeRatio(25_000, 100))).toBe('250 : 1');
    expect(formatExchangeRatio(exchangeRatio(4, 10))).toBe('1 : 2.5');
    expect(formatExchangeRatio(exchangeRatio(0, 10))).toBe('0 : 1');
    expect(exchangeRatio(5, 0)).toBe(Infinity);
    expect(formatExchangeRatio(exchangeRatio(5, 0))).toBe('∞');
    expect(exchangeRatio(0, 0)).toBeUndefined();
    expect(formatExchangeRatio(undefined)).toBe('—');
  });

  it('signs boosts but not losses', () => {
    expect(percentText(6)).toBe('6%');
    expect(percentText(undefined)).toBe('');
    expect(boostText(0.36)).toBe('+36%');
    expect(boostText(0)).toBe('0%');
  });

  it('collapses squads of one unit and level into one group', () => {
    const groups = groupUnits([
      makeUnit({ slot: -1 }),
      makeUnit({ slot: -2, unitTypeId: 'hb_lr_1', name: 'Archer', unitClass: 'light_ranged' }),
      makeUnit({ slot: -3 }),
      makeUnit({ slot: -4, level: 2 }),
    ]);
    expect(groups.map((g) => [g.name, g.level, g.squads])).toEqual([
      ['Sword Dancer', 1, 2],
      ['Archer', 1, 1],
      ['Sword Dancer', 2, 1],
    ]);
  });

  it('splits a squad into survived, healed and lost', () => {
    expect(survivalParts(makeUnit({ start: 100, end: 80, healed: 15 }))).toEqual({
      survived: 65,
      healed: 15,
      lost: 20,
    });
    const parts = survivalParts(makeUnit({ start: 13_834, end: 12_111, healed: 0 }));
    expect(parts.survived + parts.healed + parts.lost).toBe(13_834);
  });

  it('groups boosts by source in a fixed order', () => {
    const groups = groupBoosts([
      { source: 'potion', effectId: 1, action: STRENGTH },
      { source: 'ancient_wonder', effectId: 2, action: HEALTH },
      { source: 'potion', effectId: 3, action: HEALTH },
    ]);
    expect(groups.map((g) => [g.source, g.boosts.map((b) => b.effectId)])).toEqual([
      ['ancient_wonder', [2]],
      ['potion', [1, 3]],
    ]);
  });

  it('names the effects', () => {
    expect(effectLabel(STRENGTH)).toBe('Attack');
    expect(effectLabel('some_new_effect')).toBe('Some new effect');
  });
});
