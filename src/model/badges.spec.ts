import { processGoodsNames } from '../elvenar/processGoodsNames';
import { getBadgeMap, pickBadges } from './badges';

jest.mock('../chrome/storage', () => {
  const store: Record<string, string> = {};
  return {
    saveToStorage: jest.fn((key: string, value: string) => {
      store[key] = value;
      return Promise.resolve();
    }),
    getFromStorage: jest.fn((key: string) => Promise.resolve(store[key] ?? null)),
  };
});

// The goods file as the game sends it, cut down: a listed badge, a newer one, and a good that is neither.
const GOODS_FILE = JSON.stringify([
  {
    id: 'badge_brewery',
    name: 'Dwarven Brewery Badge',
    description: 'Gain this Badge by producing 25 Beverages.',
  },
  {
    id: 'wand',
    name: 'Wand',
    description: 'Gain this Magical Item by producing 100 Planks and gaining one Magical Manufacturing Enchantment.',
  },
  { id: 'blueprint', name: 'Blueprints', description: 'Blueprints can be used to upgrade your Magic Residences.' },
  { id: 'marble', name: 'Marble', quality: 1, chain: 1, type: 'common' },
]);

describe('badges', () => {
  beforeAll(async () => {
    await processGoodsNames(GOODS_FILE);
  });

  it('picks a newer badge out of the resources along with the listed ones', async () => {
    const badges = await pickBadges({ badge_brewery: 2, wand: 3, blueprint: 40, marble: 900 });
    expect(badges.badge_brewery).toBe(2);
    expect(badges.wand).toBe(3);
    expect(badges.witch_hat).toBeUndefined();
    expect('blueprint' in badges).toBe(false);
    expect('marble' in badges).toBe(false);
  });

  it("names a newer badge after the game's goods file", async () => {
    const names = await getBadgeMap();
    expect(names.wand).toBe('Wand');
    expect(names.badge_brewery).toBe('Dwarven Brewery Badge');
    // A listed badge the goods file does not carry keeps its id as its name.
    expect(names.witch_hat).toBe('witch_hat');
  });
});
