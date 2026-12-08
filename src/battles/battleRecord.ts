/**
 * One fight, as the battle log keeps it. A spire fight of several waves is one record per wave,
 * sharing the battle id, since each wave is fought, won or lost on its own.
 */
export interface BattleRecord {
  /** `${battleId}:${wave}`, unique within an account's log. */
  id: string;
  battleId: number;
  /** When the result came in, epoch ms on this machine's clock. */
  at: number;
  /** When the battle screen opened, for fights played on it. */
  startedAt?: number;

  kind: BattleKind;
  /** Instant is the "Auto fight" button; auto is "Auto" on the battle screen; manual is played turn by turn. */
  mode: BattleMode;
  outcome: BattleOutcome;

  /** 1-based. Always 1 outside the spire. */
  wave: number;
  totalWaves: number;
  /** Rounds the fight lasted, when the game said. */
  rounds?: number;

  /** The world map province fought in, for tournaments and the world map. */
  r?: number;
  q?: number;
  /** Which of the province's encounters, as the game numbers them in the request. */
  encounterIndex?: number;

  tournament?: TournamentCircumstance;
  worldMap?: WorldMapCircumstance;
  spire?: SpireCircumstance;

  /** The size of one of the player's squads in this fight. */
  playerSquadSize?: number;
  /** The player's chapter when they fought. */
  chapter?: number;

  player: BattleUnitRecord[];
  enemy: BattleUnitRecord[];

  /** Every effect the player had running that changes fights, as it stood when they fought. */
  boosts: BattleBoost[];

  /** What the fight paid, once the game said. Fights played on the battle screen are paid later. */
  rewards?: BattleReward[];
  /** Diamonds the game asked to revive the player's losses, summed over the squads. */
  reviveCost?: number;
}

export type BattleKind = 'tournament' | 'worldMap' | 'spire';
export type BattleMode = 'instant' | 'auto' | 'manual';
export type BattleOutcome = 'won' | 'lost' | 'surrendered';

export interface TournamentCircumstance {
  /** The tournament's good id, e.g. `planks`. */
  good?: string;
  /** "Province N" in the game. */
  province?: number;
  /** 1 to 6 (or more). */
  round?: number;
  /** The points this encounter promised before the player's boosts, when known. */
  basePoints?: number;
  /** The tournament points the fight's answer listed for the encounter itself, which the game does not add to the score. */
  encounterPoints?: number;
  /** The tournament points it listed for the province's round, which the fight completed: the ones the score counts. */
  provincePoints?: number;
  /**
   * The fellowship's tournament score as the game gave it straight after the fight was paid. Its
   * rise from one fight to the next is what the game credited, while nobody else in the fellowship
   * was fighting.
   */
  fellowshipTotal?: number;
}

export interface WorldMapCircumstance {
  /** The province's good, which follows from where it is. */
  good?: string;
  /** Encounters already done in the province before this fight, when known. */
  encountersDone?: number;
}

export interface SpireCircumstance {
  pointId: number;
  /** The spire's floor, 1 to 3. */
  floor?: number;
  /** The game's map id, e.g. `spire_solunarnexusartifact_2`. */
  mapId?: string;
}

export interface BattleUnitRecord {
  /** The game's unit id within the fight: -1 to -5 for the player's squads, -6 down for the enemy's. */
  slot: number;
  unitTypeId: string;
  name?: string;
  /** `light_melee`, `light_ranged`, `heavy_melee`, `heavy_ranged` or `mage`. */
  unitClass?: string;
  /** The unit's upgrade level, the number its id ends in. */
  level?: number;
  race?: string;
  /** Units in the squad when the fight (or wave) began. */
  start: number;
  /** Units standing when it ended, after any after-battle healing. */
  end: number;
  /** Units healed straight after the fight, already counted in `end`. */
  healed: number;
  /** Hitpoints of one unit in the fight, with the player's boosts. */
  hitpoints?: number;
  /** Hitpoints of one unit as the unit type has it, without boosts. */
  baseHitpoints?: number;
  baseDamage?: number;
}

/** Where a boost comes from. */
export type BoostSource = 'ancient_wonder' | 'expiring' | 'potion' | 'spire' | 'building' | 'other';

export interface BattleBoost {
  source: BoostSource;
  /** The game's effect config id. */
  effectId: number;
  /** `strength_increase`, `increase_troops_health`, `after_battle_revive_unit`, … */
  action: string;
  /** The effect's name as the game gives it, e.g. "General's Mayhem". */
  name?: string;
  /** The building it comes from, as its game id (e.g. `B_Humans_AW1`), when it is one. */
  origin?: string;
  /** The wonder's or building's level, when it has one. */
  level?: number;
  /** The building's stage, for evolving buildings. */
  stage?: number;
  /** As a fraction: 0.25 is +25%. Absent when the game's figures did not say. */
  value?: number;
  /** The player's unit types in this fight it applies to. Absent: all of them. */
  appliesTo?: string[];
  /** Seconds it had left, for boosts that run out. */
  remainingSeconds?: number;
}

export interface BattleReward {
  type: string;
  subType?: string;
  amount: number;
}

// ---------------------------------------------------------------------------------------------
// Figures derived from a record, shared by the table, the summaries and the tests.
// ---------------------------------------------------------------------------------------------

/** Units that died, before any after-battle healing brought some back. */
export const unitsKilled = (unit: BattleUnitRecord) => Math.max(0, unit.start - (unit.end - unit.healed));

/** Units the fight cost, after the healing. */
export const unitsLost = (unit: BattleUnitRecord) => Math.max(0, unit.start - unit.end);

/** The HP boost the fight itself shows, as a fraction (0.36 = +36%). */
export const observedHealthBoost = (unit: BattleUnitRecord) =>
  unit.hitpoints && unit.baseHitpoints ? unit.hitpoints / unit.baseHitpoints - 1 : undefined;

/** The reward a tournament encounter pays its points in, and nothing else does. */
export const TOURNAMENT_POINTS = 'tournamentPoints';

export const STRENGTH = 'strength_increase';
export const HEALTH = 'increase_troops_health';
/** The Spire's ancient wonder: its value is what Spire benefits are multiplied by. */
export const SPIRE_BENEFITS = 'spire_stage_effect_increase';

/** What the Spire's ancient wonder multiplies Spire benefits by; absent when it is not built. */
export const spireBenefitsFactor = (record: BattleRecord) =>
  record.boosts.find((b) => b.action === SPIRE_BENEFITS)?.value;

/** One boost's share of a unit's attack or HP. */
export interface BoostShare {
  boost: BattleBoost;
  /** What it adds, as a fraction. */
  value: number;
  /** For a Spire benefit, the Spire wonder's multiplier it was taken by; 0 when the wonder is not built. */
  factor?: number;
}

/**
 * What each boost of one action adds to a unit type. The game adds the city's boosts, the potions
 * and the Spire benefits together, and takes a Spire benefit times the factor of the Spire's ancient
 * wonder, or not at all while that wonder is not built.
 */
export const boostShares = (record: BattleRecord, action: string, unitTypeId: string): BoostShare[] => {
  const factor = spireBenefitsFactor(record) ?? 0;
  return record.boosts
    .filter((b) => b.action === action && (!b.appliesTo || b.appliesTo.includes(unitTypeId)))
    .map((boost) =>
      boost.source === 'spire'
        ? { boost, value: (boost.value ?? 0) * factor, factor }
        : { boost, value: boost.value ?? 0 },
    );
};

/** The boosts of one action that reach a unit type, added up as the game does. */
export const boostFor = (record: BattleRecord, action: string, unitTypeId: string) =>
  boostShares(record, action, unitTypeId).reduce((sum, share) => sum + share.value, 0);

/** A unit's HP boost as the fight shows it, against the one its listed boosts add up to. */
export interface FightHealthBoost {
  /** The boost to show: the listed one when the fight bears it out, else what the fight shows. */
  value: number;
  /** The unit's hitpoints over its base, which the dropped fraction of a hitpoint pulls below the boost. */
  measured: number;
  listed: number;
  /** Whether the listed boost gives the hitpoints the fight shows. */
  confirmed: boolean;
}

/**
 * A unit's HP boost, checked against the fight. The game drops the fraction of a hitpoint, so 128
 * hitpoints with +30% fight with 166 and measure +29.7%: the listed boost stands whenever it gives
 * the fight's hitpoints to within that fraction.
 */
export const fightHealthBoost = (record: BattleRecord, unit: BattleUnitRecord): FightHealthBoost | undefined => {
  const measured = observedHealthBoost(unit);
  if (measured === undefined || !unit.baseHitpoints || unit.hitpoints === undefined) {
    return undefined;
  }
  const listed = boostFor(record, HEALTH, unit.unitTypeId);
  const expected = unit.baseHitpoints * (1 + listed);
  const confirmed = Math.abs(expected - unit.hitpoints) < 1;
  return { value: confirmed ? listed : measured, measured, listed, confirmed };
};
