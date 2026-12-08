import { sendRuntime } from '../chrome/messages';
import { AccountData } from '../elvenar/Accounts';
import { Effect } from '../model/effect';
import { ElvenarRequestResponseEntry } from '../model/elvenarRequestResponseEntry';
import { ExtensionSharedInfo } from '../model/extensionSharedInfo';
import { clearStorage, stored } from '../testing/fakeStorage';
import { BattleUnitVO } from './battleCapture';
import { battleLogIndexKey, readBattleLog } from './battleLogStore';
import {
  processBattleEffectsAtStartup,
  processBattleEffectSources,
  processBattleEffectsUpdate,
  processBattleFellowshipTotal,
  processBattleProvinceInformation,
  processBattleSettled,
  processBattleSpireState,
  processBattleStart,
  processBattleSubmit,
  processBattleTournamentProvinces,
  processInstantBattle,
  processSpireInstantBattle,
  saveBattleEffectConfigs,
} from './processBattles';

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('../chrome/storage', () => require('../testing/fakeStorage').storageModule);
jest.mock('../chrome/messages', () => ({ sendRuntime: jest.fn(() => Promise.resolve()) }));

const account: AccountData = {} as AccountData;
jest.mock('../elvenar/accountStore', () => ({ getAccountBySessionId: () => account }));

const sharedInfo = { sessionId: 's' } as ExtensionSharedInfo;
const ACCOUNT_ID = '1@en1';

const entry = (requestClass: string, requestMethod: string, responseData: unknown, requestData: unknown = []) => ({
  __class__: 'ServerResponseVO',
  requestClass,
  requestMethod,
  requestData,
  responseData,
  requestId: 1,
});

const unit = (
  unitId: number,
  unitTypeId: string,
  start: number,
  end: number,
  extra: Partial<BattleUnitVO> = {},
): BattleUnitVO => ({
  unitId,
  teamFlag: unitId > -6 ? 1 : 2,
  startAmountOfUnits: start,
  ...(end ? { amountOfUnits: end } : {}),
  clusterSize: unitId > -6 ? 1000 : 7,
  unitType: { unitTypeId, name: unitTypeId.toUpperCase(), unitClass: 'light_ranged', hitpoints: 100 },
  ...extra,
});

const armies = [
  unit(-1, 'hb_lr_5', 1000, 900, { amountOfHealedUnits: 20, startHitpoints: 136 }),
  unit(-2, 'hb_lr_5', 1000, 1000),
  unit(-6, 'mob_tglr_3', 5000, 0),
];

beforeEach(() => {
  clearStorage();
  for (const key of Object.keys(account)) delete (account as unknown as Record<string, unknown>)[key];
  Object.assign(account, {
    cityQuery: {
      accountId: ACCOUNT_ID,
      chapter: 22,
      cityEntities: [{ id: 372, cityentity_id: 'B_Humans_AW1_5', level: 5 }],
    },
    worldMap: { frontier: [], incomplete: { '4,-2': 3 } },
  });
  jest.mocked(sendRuntime).mockClear();
});

const run = async (
  processor: (
    r: ElvenarRequestResponseEntry[],
    s: ExtensionSharedInfo,
    q: ElvenarRequestResponseEntry,
  ) => Promise<unknown>,
  requestClass: string,
  requestMethod: string,
  requestData: unknown,
  responses: ElvenarRequestResponseEntry[],
) => processor(responses, sharedInfo, entry(requestClass, requestMethod, undefined, requestData));

describe('instant fights on the world map and in the tournament', () => {
  it('records a tournament fight with its province, round, boosts and rewards', async () => {
    await saveBattleEffectConfigs([
      {
        effectId: 106,
        action: 'increase_troops_health',
        targets: ['self'],
        origins: ['B_Humans_AW1'],
        values: { '5': 0.11 },
        type: 'entities',
      } as unknown as Effect,
    ]);
    await processBattleEffectsUpdate(
      [
        entry('EffectsService', 'update', [
          {
            confId: 106,
            actionId: 'increase_troops_health',
            level: 5,
            ownerId: '372',
            owner: 'city_entity',
            type: 'ancient_wonder',
          },
        ]),
      ],
      sharedInfo,
    );
    await processBattleTournamentProvinces(
      [
        entry('TournamentService', 'getProvincesOverview', {
          provinces: [{ number: 12, r: -3, q: 5, level: 2, baseTournamentPointsAmount: 36 }],
        }),
      ],
      sharedInfo,
    );
    await run(
      processBattleProvinceInformation,
      'WorldMapService',
      'getProvinceInformation',
      [-3, 5],
      [
        entry('WorldMapService', 'getProvinceInformation', {
          __class__: 'TournamentProvinceEncountersVO',
          good_id: 'planks',
          playerSquadSize: 1000,
          baseTournamentPointsAmount: 36,
        }),
      ],
    );

    await run(
      processInstantBattle,
      'BattlefieldService',
      'instantBattle',
      [-3, 5, 0, []],
      [
        entry('TournamentService', 'updateAllTournamentProvinces', [{ number: 12, r: -3, q: 5, level: 3 }]),
        entry('TournamentService', 'updateTournamentPoints', 123456),
        entry('BattlefieldService', 'instantBattle', {
          battleId: 77,
          completedWave: 1,
          totalWaves: 1,
          state: { winnerBit: 1, round: 3, unitsOrder: armies },
          reviveCosts: { __class__: 'Dictionary', '-1': 4, '-2': 0 },
          encounter_result: {
            r: -3,
            q: 5,
            encounterRewards: [{ type: 'tournamentPoints', amount: 20 }],
            provinceRewards: [
              { type: 'tournamentPoints', amount: 30 },
              { type: 'knowledge_points', amount: 1 },
            ],
          },
        }),
      ],
    );

    const [record] = await readBattleLog(ACCOUNT_ID);
    expect(record).toMatchObject({
      id: '77:1',
      kind: 'tournament',
      mode: 'instant',
      outcome: 'won',
      wave: 1,
      totalWaves: 1,
      rounds: 3,
      r: -3,
      q: 5,
      encounterIndex: 0,
      tournament: {
        good: 'planks',
        province: 12,
        round: 3,
        basePoints: 36,
        encounterPoints: 20,
        provincePoints: 30,
        fellowshipTotal: 123456,
      },
      playerSquadSize: 1000,
      chapter: 22,
      reviveCost: 4,
      rewards: [
        // Only the round's 30 go to the score, not the encounter's 20 (measured in the game).
        { type: 'tournamentPoints', amount: 30 },
        { type: 'knowledge_points', amount: 1 },
      ],
      boosts: [{ source: 'ancient_wonder', origin: 'B_Humans_AW1_5', value: 0.11 }],
    });
    expect(record.player).toEqual([
      expect.objectContaining({
        slot: -1,
        unitTypeId: 'hb_lr_5',
        level: 5,
        start: 1000,
        end: 900,
        healed: 20,
        hitpoints: 136,
        baseHitpoints: 100,
      }),
      expect.objectContaining({ slot: -2, start: 1000, end: 1000, healed: 0 }),
    ]);
    expect(record.enemy).toEqual([
      expect.objectContaining({ slot: -6, unitTypeId: 'mob_tglr_3', start: 5000, end: 0 }),
    ]);
    expect(sendRuntime).toHaveBeenCalledWith('battleLogUpdated', { accountId: ACCOUNT_ID });
  });

  it('records a world map fight with the province good and the encounters done', async () => {
    await run(
      processInstantBattle,
      'BattlefieldService',
      'instantBattle',
      [4, -2, 3, []],
      [entry('BattlefieldService', 'instantBattle', { battleId: 5, state: { winnerBit: 2, unitsOrder: armies } })],
    );
    const [record] = await readBattleLog(ACCOUNT_ID);
    expect(record).toMatchObject({ kind: 'worldMap', outcome: 'lost', worldMap: { encountersDone: 3 } });
    expect(record.worldMap?.good).toBeDefined();
    expect(record.rewards).toEqual([]);
  });
});

describe('fights on the battle screen', () => {
  it('takes a plain province for the world map, whatever tournament fields its answer carries', async () => {
    await run(
      processBattleProvinceInformation,
      'WorldMapService',
      'getProvinceInformation',
      [32, 8],
      [
        entry('WorldMapService', 'getProvinceInformation', {
          __class__: 'ProvinceEncountersVO',
          good_id: 'elixir',
          playerSquadSize: 26000,
        }),
      ],
    );
    await run(
      processBattleStart,
      'BattlefieldService',
      'start',
      [32, 8, 0, []],
      [entry('BattlefieldService', 'start', { battleId: 12 })],
    );
    await run(
      processBattleSubmit,
      'BattleService',
      'submit',
      [12, {}, false],
      [entry('BattleService', 'submit', { battleId: 12, state: { winnerBit: 1, unitsOrder: armies } })],
    );
    const [record] = await readBattleLog(ACCOUNT_ID);
    expect(record).toMatchObject({ kind: 'worldMap', mode: 'manual', r: 32, q: 8 });
    expect(record.tournament).toBeUndefined();
  });

  it('records a fight lost to the last unit, as the world map fight the screen says it is', async () => {
    // The province's answer says tournament, as it may for a province that is the tournament's too.
    await run(
      processBattleProvinceInformation,
      'WorldMapService',
      'getProvinceInformation',
      [32, 8],
      [
        entry('WorldMapService', 'getProvinceInformation', {
          __class__: 'TournamentProvinceEncountersVO',
          good_id: 'elixir',
        }),
      ],
    );
    await run(
      processBattleStart,
      'BattlefieldService',
      'start',
      [32, 8, 6, []],
      [entry('BattlefieldService', 'start', { battleId: 13 })],
    );
    const wipedOut = [unit(-1, 'hb_lr_5', 1000, 0), unit(-2, 'hb_lr_5', 1000, 0), unit(-6, 'mob_tglr_3', 5000, 3100)];
    await run(
      processBattleSubmit,
      'BattleService',
      'submit',
      [13, {}, true],
      [entry('BattleService', 'submit', { battleId: 13, state: { winnerBit: 2, unitsOrder: wipedOut } })],
    );
    const [record] = await readBattleLog(ACCOUNT_ID);
    expect(record).toMatchObject({ kind: 'worldMap', mode: 'auto', outcome: 'lost', r: 32, q: 8, encounterIndex: 6 });
    expect(record.player.map((u) => [u.start, u.end])).toEqual([
      [1000, 0],
      [1000, 0],
    ]);
    expect(record.rewards).toEqual([]);
    expect(record.tournament).toBeUndefined();
  });

  it('takes an Auto fight for the world map when it pays no tournament points', async () => {
    await run(
      processBattleProvinceInformation,
      'WorldMapService',
      'getProvinceInformation',
      [32, 8],
      [
        entry('WorldMapService', 'getProvinceInformation', {
          __class__: 'TournamentProvinceEncountersVO',
          good_id: 'elixir',
        }),
      ],
    );
    await run(
      processInstantBattle,
      'BattlefieldService',
      'instantBattle',
      [32, 8, 0, []],
      [
        entry('BattlefieldService', 'instantBattle', {
          battleId: 14,
          state: { winnerBit: 1, unitsOrder: armies },
          encounter_result: {
            r: 32,
            q: 8,
            encounterRewards: [
              { type: 'good', subType: 'relic_elixir', amount: 1 },
              { type: 'ranking', subType: 'global', amount: 21 },
            ],
          },
        }),
      ],
    );
    const [record] = await readBattleLog(ACCOUNT_ID);
    expect(record).toMatchObject({ kind: 'worldMap', rewards: [{ type: 'good' }, { type: 'ranking' }] });
    expect(record.worldMap?.good).toBeDefined();
    expect(record.tournament).toBeUndefined();
  });

  it('records an Auto fight when its last turn comes back, and pays it when the world map opens', async () => {
    await run(
      processBattleStart,
      'BattlefieldService',
      'start',
      [-3, 5, 0, []],
      [
        entry('BattlefieldService', 'start', {
          battleId: 9,
          battleType: { __class__: 'TournamentBattleTypeVO' },
          startTime: 1_800_000_000,
          state: { unitsOrder: armies },
        }),
      ],
    );
    await run(
      processBattleSubmit,
      'BattleService',
      'submit',
      [9, {}, false],
      [entry('BattleService', 'submit', { battleId: 9, state: { unitsOrder: armies } })],
    );
    expect(await readBattleLog(ACCOUNT_ID)).toEqual([]);

    await run(
      processBattleSubmit,
      'BattleService',
      'submit',
      [9, {}, true],
      [
        entry('BattleService', 'submit', {
          battleId: 9,
          completedWave: 1,
          totalWaves: 1,
          state: { winnerBit: 1, unitsOrder: armies },
        }),
      ],
    );
    let [record] = await readBattleLog(ACCOUNT_ID);
    expect(record).toMatchObject({
      id: '9:1',
      kind: 'tournament',
      mode: 'auto',
      outcome: 'won',
      startedAt: 1_800_000_000_000,
    });
    expect(record.rewards).toBeUndefined();
    expect(account.battleLogContext?.pending).toEqual({});

    await processBattleSettled(
      [
        entry('WorldMapService', 'fetchInitialWorldMapData', {
          unlock_encounter_reward_vo: {
            r: -3,
            q: 5,
            encounterRewards: [{ type: 'tournamentPoints', amount: 31 }],
            provinceRewards: [{ type: 'tournamentPoints', amount: 47 }],
          },
        }),
      ],
      sharedInfo,
    );
    [record] = await readBattleLog(ACCOUNT_ID);
    expect(record.rewards).toEqual([{ type: 'tournamentPoints', amount: 47 }]);
    expect(record.tournament).toMatchObject({ encounterPoints: 31, provincePoints: 47 });
    expect(record.tournament?.fellowshipTotal).toBeUndefined();

    // The fellowship's score comes after the payment in the same batch.
    await processBattleFellowshipTotal([entry('TournamentService', 'updateTournamentPoints', 98765)], sharedInfo);
    [record] = await readBattleLog(ACCOUNT_ID);
    expect(record.tournament?.fellowshipTotal).toBe(98765);
  });

  it('records a fight played by hand, and leaves a surrender out', async () => {
    await run(
      processBattleStart,
      'BattlefieldService',
      'start',
      [4, -2, 1, []],
      [entry('BattlefieldService', 'start', { battleId: 10, battleType: { __class__: 'WorldMapBattleTypeVO' } })],
    );
    await run(
      processBattleSubmit,
      'BattleService',
      'submit',
      [10, {}, false],
      [entry('BattleService', 'submit', { battleId: 10, state: { winnerBit: 1, unitsOrder: armies } })],
    );
    await run(
      processBattleStart,
      'BattlefieldService',
      'start',
      [4, -2, 1, []],
      [entry('BattlefieldService', 'start', { battleId: 11, battleType: { __class__: 'WorldMapBattleTypeVO' } })],
    );
    await run(
      processBattleSubmit,
      'BattleService',
      'surrender',
      [11],
      [entry('BattleService', 'surrender', { battleId: 11, state: { unitsOrder: armies } })],
    );
    const log = await readBattleLog(ACCOUNT_ID);
    expect(log.map((r) => [r.id, r.kind, r.mode, r.outcome, r.encounterIndex])).toEqual([
      ['10:1', 'worldMap', 'manual', 'won', 1],
    ]);
    expect(account.battleLogContext?.pending).toEqual({});
  });
});

describe('the spire', () => {
  it('records each instant wave on the floor the player is on', async () => {
    await processBattleSpireState([entry('SpireService', 'getData', { mapId: 'spire_x_2', level: 2 })], sharedInfo);
    await run(
      processSpireInstantBattle,
      'SpireBattleService',
      'instantBattle',
      [7, []],
      [
        entry('SpireBattleService', 'instantBattle', {
          battleId: 30,
          completedWave: 1,
          totalWaves: 2,
          state: { winnerBit: 1, unitsOrder: armies },
        }),
      ],
    );
    expect(account.battleLogContext?.pending?.['30']).toMatchObject({ pointId: 7 });
    await run(
      processSpireInstantBattle,
      'SpireBattleService',
      'instantNextWave',
      [30],
      [
        entry('SpireBattleService', 'instantNextWave', {
          battleId: 30,
          completedWave: 2,
          totalWaves: 2,
          state: { winnerBit: 1, unitsOrder: [unit(-1, 'hb_lr_5', 900, 850), unit(-7, 'mob_x_3', 10, 0)] },
        }),
      ],
    );
    const log = await readBattleLog(ACCOUNT_ID);
    expect(log.map((r) => [r.id, r.wave, r.totalWaves, r.mode, r.spire])).toEqual([
      ['30:1', 1, 2, 'instant', { pointId: 7, floor: 2, mapId: 'spire_x_2' }],
      ['30:2', 2, 2, 'instant', { pointId: 7, floor: 2, mapId: 'spire_x_2' }],
    ]);
    expect(log[1].player[0]).toMatchObject({ start: 900, end: 850 });
    expect(account.battleLogContext?.pending).toEqual({});
  });

  it('records a wave played on the battle screen', async () => {
    await run(
      processBattleStart,
      'SpireBattleService',
      'startBattle',
      [3, []],
      [entry('SpireBattleService', 'startBattle', { battleId: 40 })],
    );
    await run(
      processBattleSubmit,
      'BattleService',
      'submit',
      [40, {}, false],
      [
        entry('BattleService', 'submit', {
          battleId: 40,
          completedWave: 1,
          totalWaves: 3,
          state: { winnerBit: 2, unitsOrder: armies },
        }),
      ],
    );
    const [record] = await readBattleLog(ACCOUNT_ID);
    expect(record).toMatchObject({
      kind: 'spire',
      mode: 'manual',
      outcome: 'lost',
      wave: 1,
      totalWaves: 3,
      spire: { pointId: 3 },
    });
    expect(account.battleLogContext?.pending).toEqual({});
  });
});

it('values a potion at its effect source, from startup and the updates after', async () => {
  await saveBattleEffectConfigs([
    {
      effectId: 317,
      action: 'increase_troops_health',
      targets: ['hb_lr_5'],
      values: { '1': 1 },
      type: 'potion_effect',
      source: 'pe_317',
    } as unknown as Effect,
  ]);
  await processBattleEffectsAtStartup(
    [
      entry('StartupService', 'getData', {
        effects: [{ confId: 317, actionId: 'increase_troops_health', level: 1, type: 'cauldron', remainingTime: 3600 }],
      }),
      entry('EffectsService', 'getAllSources', [
        { name: 'pe_317', value: 0.5 },
        { name: 'squadSize', value: 1000 },
      ]),
    ],
    sharedInfo,
  );
  await processBattleEffectSources(
    [entry('EffectsService', 'updateSources', [{ name: 'pe_317', value: 0.691 }])],
    sharedInfo,
  );
  expect(account.battleLogContext?.sources).toEqual({ pe_317: 0.691, squadSize: 1000 });

  await run(
    processInstantBattle,
    'BattlefieldService',
    'instantBattle',
    [4, -2, 3, []],
    [entry('BattlefieldService', 'instantBattle', { battleId: 6, state: { winnerBit: 1, unitsOrder: armies } })],
  );
  const [record] = await readBattleLog(ACCOUNT_ID);
  expect(record.boosts).toEqual([expect.objectContaining({ source: 'potion', effectId: 317, value: 0.691 })]);
});

it('records the same fight once when its answer comes twice', async () => {
  const answer = entry('BattlefieldService', 'instantBattle', {
    battleId: 5,
    state: { winnerBit: 1, unitsOrder: armies },
  });
  await run(processInstantBattle, 'BattlefieldService', 'instantBattle', [4, -2, 3, []], [answer]);
  await run(processInstantBattle, 'BattlefieldService', 'instantBattle', [4, -2, 3, []], [answer]);
  expect(await readBattleLog(ACCOUNT_ID)).toHaveLength(1);
  expect(JSON.parse(stored[battleLogIndexKey(ACCOUNT_ID)]!)).toHaveLength(1);
});
