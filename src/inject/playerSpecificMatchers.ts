import { BATTLE_LOG_REQUESTS, BATTLE_LOG_RESPONSES } from '../battles/battleLogMessages';
import { ElvenarRequestResponseEntry } from '../model/elvenarRequestResponseEntry';
import { WORLD_MAP_RESPONSES } from '../worldmap/worldMapResponses';

export interface PlayerSpecificMatcherSpecification {
  requestSelector?: {
    requestClass: string;
    requestMethod: string;
  };
  responseSelector?: {
    requestClass: string;
    requestMethod: string;
  };
  local?: (response: ElvenarRequestResponseEntry[]) => Promise<unknown>; // local handling, don't propagate to overlay / service worker
}

export const playerSpecificMatchers: PlayerSpecificMatcherSpecification[] = [
  {
    requestSelector: {
      requestClass: 'NotificationService',
      requestMethod: 'getAllNotifications',
    },
  },
  {
    requestSelector: {
      requestClass: 'NotificationService',
      requestMethod: 'getPreviewNotifications',
    },
  },
  {
    requestSelector: {
      requestClass: 'StartupService',
      requestMethod: 'getData',
    },
  },
  {
    requestSelector: {
      requestClass: 'InventoryService',
      requestMethod: 'getItems',
    },
  },
  {
    requestSelector: {
      requestClass: 'TradeService',
      requestMethod: 'getOtherPlayersTrades',
    },
  },
  {
    requestSelector: {
      requestClass: 'CauldronService',
      requestMethod: 'getIngredients',
    },
  },
  {
    requestSelector: {
      requestClass: 'CauldronService',
      requestMethod: 'getPotionEffects',
    },
  },
  {
    requestSelector: {
      requestClass: 'CauldronService',
      requestMethod: 'setPotionEffectEnabled',
    },
  },
  {
    requestSelector: {
      requestClass: 'CauldronService',
      requestMethod: 'brew',
    },
  },
  {
    requestSelector: {
      requestClass: 'CauldronService',
      requestMethod: 'confirmGobletEffect',
    },
  },
  {
    responseSelector: {
      requestClass: 'CauldronService',
      requestMethod: 'getLastUsedGobletResult',
    },
  },
  {
    requestSelector: {
      requestClass: 'IndicatorsService',
      requestMethod: 'clearIndicator',
    },
  },
  {
    requestSelector: {
      requestClass: 'OtherPlayerService',
      requestMethod: 'visitPlayer',
    },
  },
  {
    responseSelector: {
      requestClass: 'CityResourcesService',
      requestMethod: 'getResources',
    },
  },
  {
    responseSelector: {
      requestClass: 'InventoryService',
      requestMethod: 'updateItems',
    },
  },
  {
    requestSelector: {
      requestClass: 'SpireService',
      requestMethod: 'getEncounter',
    },
  },
  {
    requestSelector: {
      requestClass: 'SpireDiplomacyService',
      requestMethod: 'submit',
    },
  },
  {
    responseSelector: {
      requestClass: 'SeasonalEventsService',
      requestMethod: 'getEvents',
    },
  },
  {
    responseSelector: {
      requestClass: 'CityMapService',
      requestMethod: 'reset',
    },
  },
  // Sales, street laying and street moves: what changed is named in the request, not in the answer.
  {
    requestSelector: {
      requestClass: 'CityMapService',
      requestMethod: 'moveBuilding',
    },
  },
  {
    requestSelector: {
      requestClass: 'CityMapService',
      requestMethod: 'removeBuilding',
    },
  },
  {
    requestSelector: {
      requestClass: 'CityMapService',
      requestMethod: 'removeStreets',
    },
  },
  {
    requestSelector: {
      requestClass: 'CityMapService',
      requestMethod: 'replaceBuildings',
    },
  },
  // A Teleport, which takes a building off the map; the other spells cast this way change nothing there.
  {
    requestSelector: {
      requestClass: 'SpellService',
      requestMethod: 'castSpellOnBuilding',
    },
  },
  {
    responseSelector: {
      requestClass: 'TranscendenceService',
      requestMethod: 'allBuildingsStates',
    },
  },
  {
    responseSelector: {
      requestClass: 'EffectsService',
      requestMethod: 'update',
    },
  },
  {
    responseSelector: {
      requestClass: 'QuestService',
      requestMethod: 'getUpdates',
    },
  },
  {
    responseSelector: {
      requestClass: 'QuestMilestoneService',
      requestMethod: 'updateQuestMilestone',
    },
  },
  {
    responseSelector: {
      requestClass: 'MultiplayerEventService',
      requestMethod: 'updateWaypoints',
    },
  },
  {
    responseSelector: {
      requestClass: 'ChestsService',
      requestMethod: 'updateChestPayInProgress',
    },
  },
  {
    responseSelector: {
      requestClass: 'MultiplayerEventService',
      requestMethod: 'updateOverview',
    },
  },
  {
    responseSelector: {
      requestClass: 'MessageService',
      requestMethod: 'getMessageOverview',
    },
  },
  {
    responseSelector: {
      requestClass: 'MessageService',
      requestMethod: 'fetchMessages',
    },
  },
  {
    responseSelector: {
      requestClass: 'MessageService',
      requestMethod: 'markMessageAsRead',
    },
  },
  {
    responseSelector: {
      requestClass: 'MessageService',
      requestMethod: 'replyMessage',
    },
  },
  {
    responseSelector: {
      requestClass: 'MessageService',
      requestMethod: 'sendGuildMessage',
    },
  },
  {
    responseSelector: {
      requestClass: 'MessageService',
      requestMethod: 'sendMessage',
    },
  },
  {
    responseSelector: {
      requestClass: 'TournamentService',
      requestMethod: 'getProvincesOverview',
    },
  },
  {
    responseSelector: {
      requestClass: 'WorldMapService',
      requestMethod: 'getProvinceInformation',
    },
  },
  {
    responseSelector: {
      requestClass: 'WorldMapService',
      requestMethod: 'updateTournamentTime',
    },
  },
  {
    responseSelector: {
      requestClass: 'ArmyService',
      requestMethod: 'addUnit',
    },
  },
  {
    responseSelector: {
      requestClass: 'AncientWonderService',
      requestMethod: 'phaseUpdated',
    },
  },
  {
    responseSelector: {
      requestClass: 'AncientWonderService',
      requestMethod: 'getOtherPlayerAncientWonders',
    },
  },
  {
    responseSelector: {
      requestClass: 'ResearchService',
      requestMethod: 'startup',
    },
  },
  // The battle log, as the player fights and as the game tells where and with what.
  ...BATTLE_LOG_REQUESTS.map(([requestClass, requestMethod]) => ({
    requestSelector: { requestClass, requestMethod },
  })),
  ...BATTLE_LOG_RESPONSES.map(([requestClass, requestMethod]) => ({
    responseSelector: { requestClass, requestMethod },
  })),
  // The world map, as the player opens it, pans it, lists incomplete provinces, scouts and fights.
  ...WORLD_MAP_RESPONSES.map(([requestClass, requestMethod]) => ({
    responseSelector: { requestClass, requestMethod },
  })),
];
