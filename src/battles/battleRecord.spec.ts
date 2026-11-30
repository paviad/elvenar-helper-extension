import { BattleBoost, boostFor, boostShares, HEALTH, SPIRE_BENEFITS, STRENGTH } from './battleRecord';
import { makeRecord, makeUnit } from './testRecords';

const mage = 'mc_ma_4';

const boost = (overrides: Partial<BattleBoost>): BattleBoost => ({
  source: 'ancient_wonder',
  effectId: 1,
  action: STRENGTH,
  ...overrides,
});

// A player's figures as the game's unit window showed them: +38.5% bonus damage from the city and
// 51.8% Spire benefits, from a 15% Spire mage damage effect.
const cityBoosts = [
  boost({ effectId: 1009, value: 0.285, appliesTo: [mage] }),
  boost({ source: 'expiring', effectId: 500, value: 0.1, appliesTo: [mage] }),
];
const spireMageDamage = boost({ source: 'spire', effectId: 715, value: 0.15, appliesTo: [mage] });
const spireWonder = boost({ effectId: 1500, action: SPIRE_BENEFITS, value: 3.4533 });

const recordWith = (boosts: BattleBoost[]) =>
  makeRecord({ player: [makeUnit({ unitTypeId: mage, unitClass: 'mage' })], boosts });

describe('boostFor', () => {
  it('adds Spire benefits times the Spire wonder, as the game does', () => {
    const record = recordWith([...cityBoosts, spireMageDamage, spireWonder]);
    expect(boostFor(record, STRENGTH, mage)).toBeCloseTo(0.385 + 0.518, 3);
  });

  it('leaves Spire benefits out while the Spire wonder is not built', () => {
    const record = recordWith([...cityBoosts, spireMageDamage]);
    expect(boostFor(record, STRENGTH, mage)).toBeCloseTo(0.385, 3);
  });

  it('counts only the boosts of the action asked for that reach the unit', () => {
    const record = recordWith([
      ...cityBoosts,
      boost({ action: HEALTH, value: 0.36 }),
      boost({ value: 0.5, appliesTo: ['hb_lr_5'] }),
    ]);
    expect(boostFor(record, STRENGTH, mage)).toBeCloseTo(0.385, 3);
    expect(boostFor(record, HEALTH, mage)).toBeCloseTo(0.36, 3);
  });
});

describe('boostShares', () => {
  it('says what each boost adds, with the factor a Spire benefit was taken by', () => {
    const shares = boostShares(recordWith([...cityBoosts, spireMageDamage, spireWonder]), STRENGTH, mage);
    expect(shares.map((s) => [s.boost.effectId, Math.round(s.value * 1000) / 1000, s.factor])).toEqual([
      [1009, 0.285, undefined],
      [500, 0.1, undefined],
      [715, 0.518, 3.4533],
    ]);
  });
});
