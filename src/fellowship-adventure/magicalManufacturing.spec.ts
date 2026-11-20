import { Effect } from '../model/effect';
import { getMmPower, mmBoostAt } from './magicalManufacturing';

const powerBoost = (origin: string, values: Record<string, number>, target = 'spell_good_production_boost_1') =>
  ({
    action: 'increase_spell_power_boost',
    origins: [origin],
    targets: [target],
    values,
  }) as unknown as Effect;

const tradeCenter = powerBoost('B_Gr6_AW2', { 1: 0.12, 21: 1, 35: 1.2 });
const entity = (cityentity_id: string, level: number) => ({ cityentity_id, level });

describe('getMmPower', () => {
  it('finds the Trade Center and its level in the city', () => {
    const power = getMmPower([tradeCenter], [entity('B_Gr6_AW2_21', 21)]);

    expect(power).toEqual({ tradeCenterLevel: 21, tradeCenterValues: tradeCenter.values, otherBoost: 0 });
  });

  it('keeps the Trade Center values without one in the city, so other levels can be tried', () => {
    const power = getMmPower([tradeCenter], []);

    expect(power.tradeCenterLevel).toBe(0);
    expect(mmBoostAt(power, 0)).toBe(0.5);
    expect(mmBoostAt(power, 35)).toBeCloseTo(1.7);
  });

  it('adds the other buildings that raise the enchantment', () => {
    const blocks = powerBoost('A_Gleaming_Blocks', { 1: 0.15 });
    const power = getMmPower([tradeCenter, blocks], [entity('B_Gr6_AW2_21', 21), entity('A_Gleaming_Blocks', 1)]);

    expect(mmBoostAt(power, 21)).toBeCloseTo(1.65);
  });

  it('leaves alone the boosts for other spells', () => {
    const provision = powerBoost('B_Fairies_AW1', { 10: 0.3 }, 'spell_supply_production_boost_1');
    const power = getMmPower([provision], [entity('B_Fairies_AW1_10', 10)]);

    expect(mmBoostAt(power, 0)).toBe(0.5);
  });
});
