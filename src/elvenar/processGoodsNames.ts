import { saveToStorage } from '../chrome/storage';
import { GoodDefinition } from '../model/goodDefinition';

/**
 * How the game describes a Fellowship Adventure badge: "Gain this Badge by producing 25 Beverages",
 * "Gain this Magical Item by gaining 8 Relics". New ones come with each Adventure, so they are
 * recognised by this rather than listed.
 */
const FA_BADGE = /^Gain this (?:Badge|[A-Za-z]+ Item) by /i;

export const processGoodsNames = async (responseText: string) => {
  const goodsNamesRaw = JSON.parse(responseText) as (GoodDefinition & { description?: string })[];

  // The tier, chain and set are what a reward naming a boosted good is worked out from.
  const goodsNames = goodsNamesRaw.map(({ id, name, quality, chain, type, description }): GoodDefinition => ({
    id,
    name,
    quality,
    chain,
    type,
    badge: FA_BADGE.test(description ?? '') || undefined,
  }));

  await setGoodsNames(goodsNames);
};

async function setGoodsNames(items: GoodDefinition[]) {
  const plain = JSON.stringify(items);
  await saveToStorage('goodsNames', plain);
}
