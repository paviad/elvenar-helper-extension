import { BattleRecord, BattleUnitRecord } from './battleRecord';

/** A squad for a hand-made fight, full and unharmed unless told otherwise. */
export const makeUnit = (overrides: Partial<BattleUnitRecord> = {}): BattleUnitRecord => ({
  slot: -1,
  unitTypeId: 'hb_lm_1',
  name: 'Sword Dancer',
  unitClass: 'light_melee',
  level: 1,
  start: 10,
  end: 10,
  healed: 0,
  ...overrides,
});

/** A won instant tournament fight, for the specs to change what they test. */
export const makeRecord = (overrides: Partial<BattleRecord> = {}): BattleRecord => ({
  id: `${overrides.battleId ?? 1}:${overrides.wave ?? 1}`,
  battleId: 1,
  at: new Date(2026, 10, 20, 12, 0).getTime(),
  kind: 'tournament',
  mode: 'instant',
  outcome: 'won',
  wave: 1,
  totalWaves: 1,
  tournament: { good: 'planks', province: 3, round: 2 },
  player: [makeUnit()],
  enemy: [
    makeUnit({ slot: -6, unitTypeId: 'en_hr_1', name: 'Orc Archer', unitClass: 'heavy_ranged', start: 20, end: 0 }),
  ],
  boosts: [],
  ...overrides,
});
