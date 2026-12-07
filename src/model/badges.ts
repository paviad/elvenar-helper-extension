import { getGoodDefinitions } from '../elvenar/getGoodsNames';

export interface Badges {
  badge_brewery: number;
  badge_carpenters: number;
  badge_farmers: number;
  badge_blacksmith: number;
  golden_bracelet: number;
  diamond_necklace: number;
  elegant_statue: number;
  witch_hat: number;
  druid_staff: number;
  badge_wonderhelper: number;
  badge_unit: number;
  money_sack: number;
  arcane_residue: number;
  recycled_potion: number;
  enchanted_tiara: number;
  ghost_in_a_bottle: number;
  /** A badge newer than this list, which the game's goods file marks as one. */
  [badge: string]: number;
}

/** A badge's id. */
export type BadgeId = keyof Badges & string;

export const badgeTypes: BadgeId[] = [
  'badge_brewery',
  'badge_carpenters',
  'badge_farmers',
  'badge_blacksmith',
  'golden_bracelet',
  'diamond_necklace',
  'elegant_statue',
  'witch_hat',
  'druid_staff',
  'badge_wonderhelper',
  'badge_unit',
  'money_sack',
  'arcane_residue',
  'recycled_potion',
  'enchanted_tiara',
  'ghost_in_a_bottle',
];

export interface Relics {
  relic_crystal: number;
  relic_elixir: number;
  relic_gems: number;
  relic_magic_dust: number;
  relic_marble: number;
  relic_planks: number;
  relic_scrolls: number;
  relic_silk: number;
  relic_steel: number;
}

/** Every badge: those listed above, and any newer one the game's goods file marks as a badge. */
export const getBadgeIds = async (): Promise<string[]> => {
  const goods = await getGoodDefinitions();
  return [...new Set<string>([...badgeTypes, ...goods.filter((good) => good.badge).map((good) => good.id)])];
};

/** The city's badges, picked out of its resources. */
export const pickBadges = async (resources: Record<string, number | undefined>): Promise<Badges> => {
  const ids = await getBadgeIds();
  return Object.fromEntries(ids.map((id) => [id, resources[id]])) as Badges;
};

export const getBadgeMap = async (): Promise<Record<string, string>> => {
  const goods = await getGoodDefinitions();
  const names = Object.fromEntries(goods.map((good) => [good.id, good.name]));
  const ids = await getBadgeIds();
  return Object.fromEntries(ids.map((id) => [id, names[id] || id]));
};
