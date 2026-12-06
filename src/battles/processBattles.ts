import { sendRuntime } from '../chrome/messages';
import { getFromStorage, saveToStorage } from '../chrome/storage';
import { AccountData } from '../elvenar/Accounts';
import { getAccountBySessionId } from '../elvenar/accountStore';
import { Effect } from '../model/effect';
import { ElvenarRequestResponseEntry } from '../model/elvenarRequestResponseEntry';
import { ExtensionSharedInfo } from '../model/extensionSharedInfo';
import { goodAt, hexKey } from '../worldmap/worldMapGeometry';
import { BattleEffectConfig, EffectVO, isBattleAction, resolveBoosts, toActiveBattleEffects } from './battleBoosts';
import {
  BattleLogContext,
  BattleRealmVO,
  BattleResultVO,
  buildRecord,
  EncounterResultVO,
  fellowshipTotalIn,
  isTournamentFight,
  outcomeOf,
  PendingBattle,
  RecordInput,
  rewardsOf,
  tournamentCircumstance,
  TournamentProvinceState,
  withKindFromRewards,
  withoutPending,
  withPending,
  withProvinceInfo,
  withTournamentPoints,
} from './battleCapture';
import { putBattles, readRecentBattles } from './battleLogStore';
import { BattleKind, BattleRecord } from './battleRecord';

/*
 * The battle log, kept from what the game already sends as the player fights. Nothing is asked of
 * the game. A fight is recorded from the answer that ends it; the answers before it (the province
 * the player opened, the battle screen opening, the spire's floor, the effects running) are kept
 * in the account so the record can say where and with what the fight was fought.
 */

const BATTLE_EFFECT_CONFIGS_KEY = 'battleEffectConfigs';

let configCache: BattleEffectConfig[] | undefined;

/** Keeps the effect configs of the effects that change fights, from the game's effect balancing. */
export const saveBattleEffectConfigs = async (effects: Effect[]) => {
  const configs: BattleEffectConfig[] = effects
    .filter((e) => isBattleAction(e.action))
    .map((e) => ({
      effectId: e.effectId,
      action: e.action,
      targets: e.targets,
      values: e.values,
      valuesStages: e.valuesStages,
      type: e.type,
      source: e.source,
      origins: e.origins,
      name: e.metadata?.name,
    }));
  configCache = configs;
  await saveToStorage(BATTLE_EFFECT_CONFIGS_KEY, JSON.stringify(configs));
};

const battleEffectConfigs = async (): Promise<BattleEffectConfig[]> => {
  if (!configCache) {
    const json = await getFromStorage(BATTLE_EFFECT_CONFIGS_KEY);
    configCache = json ? (JSON.parse(json) as BattleEffectConfig[]) : [];
  }
  return configCache;
};

// ---------------------------------------------------------------------------------------------

const find = <T>(responses: ElvenarRequestResponseEntry[], requestClass: string, requestMethod: string) =>
  responses.find((r) => r.requestClass === requestClass && r.requestMethod === requestMethod)?.responseData as
    T | undefined;

const contextOf = (account: AccountData): BattleLogContext => account.battleLogContext ?? {};

const runningTournamentGood = (account: AccountData) =>
  account.cityQuery?.tournaments?.find((t) => t.state === 'running' || t.state === 'new')?.subType;

const asNumbers = (data: unknown): unknown[] => (Array.isArray(data) ? (data as unknown[]) : []);

const num = (v: unknown) => (typeof v === 'number' ? v : 0);

/** The pieces of a record every fight has, taken from the account as it stands. */
const recordBasics = async (account: AccountData, now: number) => {
  const configs = await battleEffectConfigs();
  const entityTypes = Object.fromEntries(
    (account.cityQuery?.cityEntities ?? []).map((e) => [
      String(e.id),
      { cityentityId: e.cityentity_id, level: e.level, stage: e.stage },
    ]),
  );
  const potionBoosts = Object.fromEntries((account.cauldronEffects ?? []).map((e) => [e.id, e.boost]));
  const effects = contextOf(account).effects ?? [];
  return {
    chapter: account.cityQuery?.chapter,
    boostsFor: (unitTypeIds: string[]) =>
      resolveBoosts(effects, {
        configs,
        entityTypes,
        potionBoosts,
        sources: contextOf(account).sources ?? {},
        unitTypeIds,
        now,
      }),
  };
};

/**
 * What the battle screen says it is fighting. The game counts a fight as the tournament's only when
 * the screen's answer names the tournament's battle type, and as the world map's otherwise, with
 * none named at all. The province cannot say: the tournament's provinces are the world map's own.
 */
const battleKindOf = (realm: BattleRealmVO): BattleKind =>
  (realm.battleType?.__class__ ?? '').startsWith('Tournament') ? 'tournament' : 'worldMap';

const store = async (account: AccountData, records: (BattleRecord | undefined)[]) => {
  const accountId = account.cityQuery?.accountId;
  const kept = records.filter((r): r is BattleRecord => !!r).map(withKindFromRewards);
  if (!accountId || !kept.length) {
    return;
  }
  await putBattles(accountId, kept);
  await sendRuntime('battleLogUpdated', { accountId });
};

/** What a province fight's record says of where it was fought. */
const provinceCircumstance = (
  account: AccountData,
  r: number,
  q: number,
  batch: ElvenarRequestResponseEntry[],
  tournament: boolean,
): Pick<RecordInput, 'kind' | 'tournament' | 'worldMap'> => {
  const context = contextOf(account);
  if (tournament) {
    const after = tournamentProvincesIn(batch)?.[hexKey(r, q)];
    return {
      kind: 'tournament',
      tournament: tournamentCircumstance({ context, r, q, after, runningGood: runningTournamentGood(account) }),
    };
  }
  const done = account.worldMap?.incomplete[hexKey(r, q)];
  return {
    kind: 'worldMap',
    worldMap: { good: goodAt(r, q), ...(done !== undefined ? { encountersDone: done } : {}) },
  };
};

// ---------------------------------------------------------------------------------------------
// The context: effects, tournament provinces, province information, the spire's floor.

/** The effects running at startup. */
export const processBattleEffectsAtStartup = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const startup = find<{ effects?: EffectVO[] }>(responses, 'StartupService', 'getData');
  if (account && startup) {
    account.battleLogContext = {
      ...contextOf(account),
      effects: toActiveBattleEffects(startup.effects, Date.now()),
      sources: sourcesIn(find(responses, 'EffectsService', 'getAllSources')) ?? contextOf(account).sources,
    };
  }
};

interface EffectSourceVO {
  name?: string;
  value?: number;
}

const sourcesIn = (data: unknown): Record<string, number> | undefined =>
  Array.isArray(data)
    ? Object.fromEntries(
        (data as EffectSourceVO[])
          .filter((s) => typeof s.name === 'string' && typeof s.value === 'number')
          .map((s) => [s.name!, s.value!]),
      )
    : undefined;

/** The game sends the effect sources that changed, such as a potion's when one is drunk. */
export const processBattleEffectSources = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const changed = sourcesIn(find(responses, 'EffectsService', 'updateSources'));
  if (account && changed) {
    const context = contextOf(account);
    account.battleLogContext = { ...context, sources: { ...context.sources, ...changed } };
  }
};

/** The game lists every running effect again whenever one starts or ends. */
export const processBattleEffectsUpdate = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const effects = find<EffectVO[]>(responses, 'EffectsService', 'update');
  if (account && Array.isArray(effects)) {
    account.battleLogContext = { ...contextOf(account), effects: toActiveBattleEffects(effects, Date.now()) };
  }
};

interface ProvinceProgressVO {
  number?: number;
  r?: number;
  q?: number;
  level?: number;
  baseTournamentPointsAmount?: number;
}

const toProvinceStates = (provinces: ProvinceProgressVO[]): Record<string, TournamentProvinceState> =>
  Object.fromEntries(
    provinces.map((p) => [
      hexKey(p.r ?? 0, p.q ?? 0),
      { number: p.number, level: p.level ?? 0, basePoints: p.baseTournamentPointsAmount },
    ]),
  );

const provinceList = (data: unknown): ProvinceProgressVO[] | undefined => {
  if (Array.isArray(data)) return data as ProvinceProgressVO[];
  const provinces = (data as { provinces?: unknown } | undefined)?.provinces;
  return Array.isArray(provinces) ? (provinces as ProvinceProgressVO[]) : undefined;
};

const tournamentProvincesIn = (batch: ElvenarRequestResponseEntry[]) => {
  const list = provinceList(find(batch, 'TournamentService', 'updateAllTournamentProvinces'));
  return list ? toProvinceStates(list) : undefined;
};

/** The tournament's provinces, from its overview or the update that follows each fight. */
export const processBattleTournamentProvinces = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const entry = responses.find(
    (r) =>
      r.requestClass === 'TournamentService' &&
      (r.requestMethod === 'getProvincesOverview' || r.requestMethod === 'updateAllTournamentProvinces'),
  );
  const list = provinceList(entry?.responseData);
  if (!account || !list) {
    return;
  }
  const context = contextOf(account);
  const states = toProvinceStates(list);
  account.battleLogContext = {
    ...context,
    tournamentProvinces:
      entry?.requestMethod === 'getProvincesOverview' ? states : { ...context.tournamentProvinces, ...states },
  };
};

/** A province the player opened, which says its good and whether it is the tournament's. */
export const processBattleProvinceInformation = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  request: ElvenarRequestResponseEntry,
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const info = find<{
    __class__?: string;
    good_id?: string;
    baseTournamentPointsAmount?: number;
    playerSquadSize?: number;
  }>(responses, 'WorldMapService', 'getProvinceInformation');
  const [r, q] = asNumbers(request?.requestData).map(num);
  if (!account || !info) {
    return;
  }
  // The class says which it is. A plain province's answer may carry the tournament's fields too,
  // so they decide only an answer that does not name its class.
  const tournament = info.__class__
    ? info.__class__.startsWith('Tournament')
    : (info.baseTournamentPointsAmount ?? 0) > 0;
  account.battleLogContext = withProvinceInfo(contextOf(account), hexKey(r, q), {
    good: info.good_id,
    tournament,
    basePoints: info.baseTournamentPointsAmount,
    playerSquadSize: info.playerSquadSize,
    at: Date.now(),
  });
};

/** The spire's state, which says the floor the player is on. */
export const processBattleSpireState = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const entry = responses.find(
    (r) => r.requestClass === 'SpireService' && (r.requestMethod === 'getData' || r.requestMethod === 'updateMap'),
  );
  const spire = entry?.responseData as { mapId?: string; level?: number } | undefined;
  if (account && spire && (spire.mapId || spire.level)) {
    account.battleLogContext = { ...contextOf(account), spire: { mapId: spire.mapId, level: spire.level } };
  }
};

// ---------------------------------------------------------------------------------------------
// The fights.

/** The world map's and the tournament's "Auto fight" button: `[r, q, encounterIndex, squads]`. */
export const processInstantBattle = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  request: ElvenarRequestResponseEntry,
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const result = find<BattleResultVO>(responses, 'BattlefieldService', 'instantBattle');
  if (!account || !result?.state) {
    return;
  }
  const now = Date.now();
  const [r, q, encounterIndex] = asNumbers(request?.requestData).map(num);
  const batchHasTournament = responses.some((e) => e.requestClass === 'TournamentService');
  const tournament = isTournamentFight(contextOf(account), r, q, batchHasTournament, account.worldMap?.incomplete);
  const basics = await recordBasics(account, now);
  await store(
    account,
    [
      buildRecord({
        result,
        at: now,
        mode: 'instant',
        r,
        q,
        encounterIndex,
        ...provinceCircumstance(account, r, q, responses, tournament),
        ...basics,
        playerSquadSize: contextOf(account).provinceInfo?.[hexKey(r, q)]?.playerSquadSize,
        // The answer pays the fight there and then, and nothing when it was lost.
        rewards: rewardsOf(result.encounter_result) ?? [],
      }),
    ].map(
      (record) =>
        record &&
        withTournamentPoints(
          record,
          result.encounter_result,
          fellowshipTotalIn(find(responses, 'TournamentService', 'updateTournamentPoints')),
        ),
    ),
  );
};

/**
 * The battle screen opening: `BattlefieldService/start [r, q, encounterIndex, squads]`, the spire's
 * `startBattle [pointId, squads]` and `startNextWave [battleId]`, and `BattleService/getBattle`
 * when a fight left open is taken up again.
 */
export const processBattleStart = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  request: ElvenarRequestResponseEntry,
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const realm = find<BattleRealmVO>(responses, request.requestClass, request.requestMethod);
  if (!account || realm?.battleId === undefined) {
    return;
  }
  const now = Date.now();
  const context = contextOf(account);
  const known = context.pending?.[String(realm.battleId)];
  const data = asNumbers(request.requestData);
  const startedAt = realm.startTime ? realm.startTime * 1000 : undefined;

  let pending: PendingBattle;
  if (request.requestClass === 'SpireBattleService') {
    pending = {
      ...known,
      battleId: realm.battleId,
      kind: 'spire',
      instant: false,
      startedAt: known?.startedAt ?? startedAt,
      seenAt: now,
      pointId: request.requestMethod === 'startBattle' ? num(data[0]) : known?.pointId,
    };
  } else if (request.requestMethod === 'start') {
    const [r, q, encounterIndex] = data.map(num);
    pending = {
      battleId: realm.battleId,
      kind: battleKindOf(realm),
      startedAt,
      seenAt: now,
      r,
      q,
      encounterIndex,
    };
  } else {
    // Taken up again after a reload: what it was is known only if its start was seen.
    pending = known
      ? { ...known, seenAt: now }
      : {
          battleId: realm.battleId,
          kind: battleKindOf(realm),
          startedAt,
          seenAt: now,
        };
  }
  account.battleLogContext = withPending(context, pending, now);
};

/** A pending fight's record, from the answer that ended it or one of its waves. */
const finishPending = async (
  account: AccountData,
  pending: PendingBattle,
  result: BattleResultVO,
  mode: RecordInput['mode'],
  outcome?: RecordInput['outcome'],
) => {
  const now = Date.now();
  const context = contextOf(account);
  const basics = await recordBasics(account, now);
  const where =
    pending.kind === 'spire'
      ? {
          kind: 'spire' as const,
          spire: {
            pointId: pending.pointId ?? 0,
            ...(context.spire?.level ? { floor: context.spire.level } : {}),
            ...(context.spire?.mapId ? { mapId: context.spire.mapId } : {}),
          },
        }
      : pending.r !== undefined && pending.q !== undefined
        ? provinceCircumstance(account, pending.r, pending.q, [], pending.kind === 'tournament')
        : { kind: pending.kind };
  const record = buildRecord({
    result,
    at: now,
    mode,
    outcome,
    startedAt: pending.startedAt,
    r: pending.r,
    q: pending.q,
    encounterIndex: pending.encounterIndex,
    ...where,
    ...basics,
    playerSquadSize:
      pending.r !== undefined && pending.q !== undefined
        ? context.provinceInfo?.[hexKey(pending.r, pending.q)]?.playerSquadSize
        : undefined,
    // A province fight won on the battle screen is paid later (see processBattleSettled); a lost one
    // pays nothing. A spire wave pays nothing itself: its chest is opened afterwards, and not recorded.
    rewards:
      rewardsOf(result.encounter_result) ??
      (pending.kind === 'spire' || (outcome ?? outcomeOf(result.state)) !== 'won' ? [] : undefined),
  });
  if (!record) {
    return;
  }
  const lastWave = record.outcome !== 'won' || record.wave >= record.totalWaves;
  account.battleLogContext = lastWave
    ? withoutPending(context, pending.battleId)
    : withPending(context, { ...pending, seenAt: now }, now);
  // A surrender ends the fight but is left out of the log for now: the fights worth learning from
  // are the ones fought to the end, lost ones above all.
  if (record.outcome !== 'surrendered') {
    await store(account, [record]);
  }
};

/** A turn played on the battle screen, `[battleId, step, isAuto]`; the last one ends the fight. */
export const processBattleSubmit = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  request: ElvenarRequestResponseEntry,
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const result = find<BattleResultVO>(responses, 'BattleService', request.requestMethod);
  const data = asNumbers(request.requestData);
  const battleId = result?.battleId ?? num(data[0]);
  if (!account || !battleId) {
    return;
  }
  const context = contextOf(account);
  const pending: PendingBattle = context.pending?.[String(battleId)] ?? {
    battleId,
    kind: 'worldMap',
    seenAt: Date.now(),
  };
  if (request.requestMethod === 'submit' && data[2] === true && !pending.auto) {
    pending.auto = true;
    account.battleLogContext = withPending(context, pending, Date.now());
  }
  if (!result?.state) {
    return;
  }
  const surrendered = request.requestMethod === 'surrender';
  if (!surrendered && !result.state.winnerBit) {
    return;
  }
  await finishPending(
    account,
    pending,
    { ...result, battleId },
    pending.auto ? 'auto' : 'manual',
    surrendered ? 'surrendered' : undefined,
  );
};

/** The spire's instant waves: `instantBattle [pointId, squads]`, then `instantNextWave [battleId]`. */
export const processSpireInstantBattle = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  request: ElvenarRequestResponseEntry,
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const result = find<BattleResultVO>(responses, 'SpireBattleService', request.requestMethod);
  if (!account || result?.battleId === undefined || !result.state) {
    return;
  }
  const data = asNumbers(request.requestData);
  const known = contextOf(account).pending?.[String(result.battleId)];
  const pending: PendingBattle =
    request.requestMethod === 'instantBattle'
      ? { battleId: result.battleId, kind: 'spire', instant: true, seenAt: Date.now(), pointId: num(data[0]) }
      : (known ?? { battleId: result.battleId, kind: 'spire', instant: true, seenAt: Date.now() });
  await finishPending(account, pending, result, 'instant');
};

/** Leaving a fight unfinished from the city: there is nothing to record. */
export const processBattleRetreat = async (
  _responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
  request: ElvenarRequestResponseEntry,
  // eslint-disable-next-line @typescript-eslint/require-await
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const battleId = num(asNumbers(request.requestData)[0]);
  if (account && battleId) {
    account.battleLogContext = withoutPending(contextOf(account), battleId);
  }
};

const SETTLE_WITHIN_MS = 3 * 24 * 3600 * 1000;

/**
 * A fight won on the battle screen is paid when the world map is next opened, with what that
 * encounter gave. It goes to the latest won fight in that province still waiting to be paid.
 */
export const processBattleSettled = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const accountId = account?.cityQuery?.accountId;
  const data = find<{ unlock_encounter_reward_vo?: EncounterResultVO }>(
    responses,
    'WorldMapService',
    'fetchInitialWorldMapData',
  );
  const reward = data?.unlock_encounter_reward_vo;
  if (!account || !accountId || !reward) {
    return;
  }
  const rewards = rewardsOf(reward);
  if (!rewards?.length) {
    return;
  }
  const now = Date.now();
  const recent = await readRecentBattles(accountId, 2);
  const unpaid = recent
    .filter(
      (b) =>
        b.outcome === 'won' &&
        b.mode !== 'instant' &&
        !b.rewards &&
        b.r === (reward.r ?? 0) &&
        b.q === (reward.q ?? 0) &&
        now - b.at < SETTLE_WITHIN_MS,
    )
    .at(-1);
  if (unpaid) {
    // The fellowship's score comes in the same batch, before or after this answer.
    const total = contextOf(account).fellowshipTotal;
    const fresh = total && now - total.at < SCORE_WITH_PAYMENT_MS ? total.value : undefined;
    account.battleLogContext = { ...contextOf(account), lastSettled: { id: unpaid.id, at: now } };
    await store(account, [withTournamentPoints(withKindFromRewards({ ...unpaid, rewards }), reward, fresh)]);
  }
};

/** How far apart a payment and the fellowship score sent with it can be read. */
const SCORE_WITH_PAYMENT_MS = 5000;

/**
 * The fellowship's tournament score, which the game sends after every tournament fight it pays.
 * An Auto fight's answer carries it and is recorded with it; a fight paid when the world map opens
 * gets it here, when it comes after the payment.
 */
export const processBattleFellowshipTotal = async (
  responses: ElvenarRequestResponseEntry[],
  sharedInfo: ExtensionSharedInfo,
): Promise<void> => {
  const account = getAccountBySessionId(sharedInfo.sessionId);
  const accountId = account?.cityQuery?.accountId;
  const value = fellowshipTotalIn(find(responses, 'TournamentService', 'updateTournamentPoints'));
  if (!account || !accountId || value === undefined) {
    return;
  }
  const now = Date.now();
  const context = contextOf(account);
  account.battleLogContext = { ...context, fellowshipTotal: { value, at: now } };
  const settled = context.lastSettled;
  if (!settled || now - settled.at >= SCORE_WITH_PAYMENT_MS) {
    return;
  }
  const record = (await readRecentBattles(accountId, 2)).find((b) => b.id === settled.id);
  if (record?.tournament && record.tournament.fellowshipTotal === undefined) {
    await store(account, [{ ...record, tournament: { ...record.tournament, fellowshipTotal: value } }]);
  }
};
