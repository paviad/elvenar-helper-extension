import { Effect } from '../model/effect';

/** What Magical Manufacturing adds to a manufactory's production before anything raises it. */
export const MM_BASE_BOOST = 0.5;
export const TRADE_CENTER = 'B_Gr6_AW2';
export const TRADE_CENTER_MAX_LEVEL = 35;
const MM_SPELL = 'spell_good_production_boost_1';

export interface MmPower {
  /** The Elvenar Trade Center's level in the city, 0 without one. */
  tradeCenterLevel: number;
  /** The Trade Center's boost to the enchantment by wonder level, as a fraction. */
  tradeCenterValues: Record<string, number>;
  /** What every other building in the city adds to the enchantment, as a fraction. */
  otherBoost: number;
}

/**
 * The buildings that raise Magical Manufacturing's strength. The game adds each one's value for
 * its level to the spell's own 50%, so a level-21 Trade Center makes the enchantment +150%.
 * The Trade Center is kept apart so the level it is reckoned at can be chosen.
 */
export function getMmPower(effects: Effect[], entities: { cityentity_id: string; level: number }[]): MmPower {
  const power: MmPower = { tradeCenterLevel: 0, tradeCenterValues: {}, otherBoost: 0 };
  const boosts = effects.filter((e) => e.action === 'increase_spell_power_boost' && e.targets?.includes(MM_SPELL));
  for (const effect of boosts) {
    const isTradeCenter = effect.origins?.includes(TRADE_CENTER) ?? false;
    if (isTradeCenter) {
      power.tradeCenterValues = effect.values ?? {};
    }
    for (const entity of entities) {
      if (!effect.origins?.some((origin) => entity.cityentity_id.startsWith(origin))) {
        continue;
      }
      if (isTradeCenter) {
        power.tradeCenterLevel = entity.level;
      } else {
        power.otherBoost += effect.values?.[entity.level] ?? 0;
      }
    }
  }
  return power;
}

/** The enchantment's whole boost, as a fraction, with the Trade Center at `tradeCenterLevel`. */
export function mmBoostAt(power: MmPower, tradeCenterLevel: number): number {
  return MM_BASE_BOOST + (power.tradeCenterValues[tradeCenterLevel] ?? 0) + power.otherBoost;
}
