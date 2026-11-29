import { BattleBoost, BattleUnitRecord, BoostSource, HEALTH, STRENGTH } from './battleRecord';

/*
 * Pure helpers the battle log's look is built from, kept apart from the components so they can be tested.
 */

export const battlesText = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'battle' : 'battles'}`;

const UNITS: [number, string][] = [
  [1e9, 'B'],
  [1e6, 'M'],
  [1e3, 'K'],
];

/**
 * A big figure in three significant digits, such as 21.7K or 1.3M, so it fits a tile; figures below ten
 * thousand are written in full since they already fit.
 */
export const compactNumber = (n: number) => {
  const size = Math.abs(n);
  if (size < 10_000) return n.toLocaleString();
  for (let i = 0; i < UNITS.length; i++) {
    const [unit, suffix] = UNITS[i];
    if (size < unit) continue;
    const scaled = size / unit;
    const decimals = scaled < 100 ? 1 : 0;
    const rounded = Math.round(scaled * 10 ** decimals) / 10 ** decimals;
    // 999.96K rounds to 1000K, which reads better as the next unit up.
    if (rounded >= 1000 && i > 0) {
      const [, bigger] = UNITS[i - 1];
      return `${n < 0 ? '-' : ''}1${bigger}`;
    }
    return `${n < 0 ? '-' : ''}${rounded}${suffix}`;
  }
  return n.toLocaleString();
};

/** Enemy units killed per unit of yours lost; Infinity when you lost none, undefined when nobody lost any. */
export const exchangeRatio = (enemyLost: number, unitsLost: number) => {
  if (unitsLost > 0) return enemyLost / unitsLost;
  return enemyLost > 0 ? Infinity : undefined;
};

const ratioPart = (n: number) =>
  n >= 100 ? Math.round(n).toLocaleString() : (Math.round(n * 10) / 10).toLocaleString();

/** "51.6 : 1", or "1 : 2.5" when you lost more than you killed, which reads better than "0.4 : 1". */
export const formatExchangeRatio = (ratio: number | undefined) => {
  if (ratio === undefined) return '—';
  if (ratio === Infinity) return '∞';
  if (ratio === 0) return '0 : 1';
  return ratio >= 1 ? `${ratioPart(ratio)} : 1` : `1 : ${ratioPart(1 / ratio)}`;
};

/** A percentage of units, never signed: a loss is not a gain. */
export const percentText = (value: number | undefined) => (value === undefined ? '' : `${value}%`);

/** A boost as a fraction, signed: 0.36 is "+36%". */
export const boostText = (fraction: number | undefined) =>
  fraction === undefined ? '' : `${fraction > 0 ? '+' : ''}${Math.round(fraction * 1000) / 10}%`;

/** Squads of one unit type and level, shown as one chip with a count. */
export interface UnitGroup {
  key: string;
  name: string;
  unitClass?: string;
  level?: number;
  squads: number;
}

export const groupUnits = (units: BattleUnitRecord[]): UnitGroup[] => {
  const groups = new Map<string, UnitGroup>();
  for (const unit of units) {
    const key = `${unit.unitTypeId}|${unit.level ?? ''}`;
    const group = groups.get(key);
    if (group) group.squads++;
    else
      groups.set(key, {
        key,
        name: unit.name || unit.unitTypeId,
        unitClass: unit.unitClass,
        level: unit.level,
        squads: 1,
      });
  }
  return [...groups.values()];
};

/**
 * How a squad ended, in parts that add up to the units it started with: those that stood, those the healing
 * brought back, and those lost for good.
 */
export const survivalParts = (unit: BattleUnitRecord) => {
  const healed = Math.max(0, Math.min(unit.healed, unit.end));
  const survived = Math.max(0, unit.end - healed);
  const lost = Math.max(0, unit.start - unit.end);
  return { survived, healed, lost };
};

const SOURCE_ORDER: BoostSource[] = ['ancient_wonder', 'expiring', 'potion', 'spire', 'building', 'other'];

/** The boosts by where they come from, in a fixed order, keeping the order the game listed them in within each. */
export const groupBoosts = (boosts: BattleBoost[]) =>
  SOURCE_ORDER.map((source) => ({
    source,
    boosts: boosts.filter((b) => (SOURCE_ORDER.includes(b.source) ? b.source : 'other') === source),
  })).filter((group) => group.boosts.length > 0);

const EFFECT_LABELS: Record<string, string> = {
  [STRENGTH]: 'Attack',
  [HEALTH]: 'HP',
  after_battle_revive_unit: 'Healing after the fight',
};

export const effectLabel = (action: string) => {
  if (EFFECT_LABELS[action]) return EFFECT_LABELS[action];
  const words = action.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};
