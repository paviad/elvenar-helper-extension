import { pickBadges, Relics } from '../model/badges';
import { ExtensionSharedInfo } from '../model/extensionSharedInfo';
import { getAccountBySessionId } from './accountStore';

export const processCityResourcesUpdate = async (untypedJson: unknown, sharedInfo: ExtensionSharedInfo) => {
  const responseJson = untypedJson as {
    requestClass: string;
    requestMethod: string;
    responseData: unknown;
  }[];

  const json = responseJson.find(
    (entry) => entry.requestClass === 'CityResourcesService' && entry.requestMethod === 'getResources',
  );

  const cityResources = json?.responseData as
    | {
        resources: Record<string, number>;
      }
    | undefined;

  const { __class__, ...resources } = cityResources?.resources || {};

  const badges = await pickBadges(resources);

  const relics: Relics = {
    relic_crystal: resources.relic_crystal,
    relic_elixir: resources.relic_elixir,
    relic_gems: resources.relic_gems,
    relic_magic_dust: resources.relic_magic_dust,
    relic_marble: resources.relic_marble,
    relic_planks: resources.relic_planks,
    relic_scrolls: resources.relic_scrolls,
    relic_silk: resources.relic_silk,
    relic_steel: resources.relic_steel,
  };

  const accountData = getAccountBySessionId(sharedInfo.sessionId);
  if (accountData?.cityQuery) {
    accountData.cityQuery.cityResources = resources;
    accountData.cityQuery.badges = badges;
    accountData.cityQuery.relics = relics;
  }
};
