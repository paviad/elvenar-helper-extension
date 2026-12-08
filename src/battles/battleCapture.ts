import { goodAt, hexKey } from '../worldmap/worldMapGeometry';
import { ActiveBattleEffect } from './battleBoosts';
import {
  BattleBoost,
  BattleKind,
  BattleMode,
  BattleOutcome,
  BattleRecord,
  BattleReward,
  BattleUnitRecord,
  SpireCircumstance,
  TOURNAMENT_POINTS,
  TournamentCircumstance,
  WorldMapCircumstance,
} from './battleRecord';

// The game's battle answers. It leaves a number out of its JSON when it is 0, a dead squad's
// units and an x of 0 included, so every number here is optional.

export interface UnitTypeVO {
  unitTypeId?: string;
  name?: string;
  unitClass?: string;
  hitpoints?: number;
  baseDamage?: number;
  race?: string;
}

export interface BattleUnitVO {
  unitId?: number;
  teamFlag?: number;
  amountOfUnits?: number;
  startAmountOfUnits?: number;
  amountOfHealedUnits?: number;
  startHitpoints?: number;
  clusterSize?: number;
  unitType?: UnitTypeVO;
}

export interface BattleStateVO {
  /** 1 when the player won, 2 when they lost; absent while the fight goes on. */
  winnerBit?: number;
  surrenderBit?: number;
  round?: number;
  unitsOrder?: BattleUnitVO[];
}

/** The answer that ends a fight or a wave: a submit, an instant battle, a spire wave. */
export interface BattleResultVO {
  state?: BattleStateVO;
  battleId?: number;
  completedWave?: number;
  totalWaves?: number;
  reviveCosts?: Record<string, number | string>;
  encounter_result?: EncounterResultVO;
}

export interface RewardVO {
  type?: string;
  subType?: string;
  amount?: number;
}

export interface EncounterResultVO {
  r?: number;
  q?: number;
  encounterRewards?: RewardVO[];
  provinceRewards?: RewardVO[];
}

/** The battle screen's answer when a fight starts there. */
export interface BattleRealmVO {
  battleId?: number;
  battleType?: { __class__?: string };
  /** Seconds. */
  startTime?: number;
  state?: BattleStateVO;
}

export interface UnitSquadVO {
  unitTypeId?: string;
  size?: number;
}

// ---------------------------------------------------------------------------------------------

/** What is known of a fight that has started and not yet ended, kept in the account between answers. */
export interface PendingBattle {
  battleId: number;
  kind: BattleKind;
  /** Set once any turn was handed to the game's Auto. */
  auto?: boolean;
  /** Spire waves fought with the instant button. */
  instant?: boolean;
  startedAt?: number;
  /** When it was last heard of, to drop fights that were never finished. */
  seenAt: number;
  r?: number;
  q?: number;
  encounterIndex?: number;
  pointId?: number;
}

export interface TournamentProvinceState {
  number?: number;
  /** Rounds done. */
  level?: number;
  basePoints?: number;
}

export interface ProvinceInformation {
  good?: string;
  tournament: boolean;
  basePoints?: number;
  playerSquadSize?: number;
  at: number;
}

/** What the battle log keeps in the account, to say where and how a fight was fought. */
export interface BattleLogContext {
  effects?: ActiveBattleEffect[];
  /** By `r,q`, from the tournament's province overview. */
  tournamentProvinces?: Record<string, TournamentProvinceState>;
  /** The latest provinces the player opened, by `r,q`. */
  provinceInfo?: Record<string, ProvinceInformation>;
  spire?: { mapId?: string; level?: number };
  /** By battle id. */
  pending?: Record<string, PendingBattle>;
  /** The game's effect sources by name, which a potion's strength is read from. */
  sources?: Record<string, number>;
  /** The fellowship's tournament score as the game last gave it, and when. */
  fellowshipTotal?: { value: number; at: number };
  /** The fight last paid when the world map opened, which the score that comes with it belongs to. */
  lastSettled?: { id: string; at: number };
}

const PROVINCE_INFO_KEPT = 12;
const PENDING_KEPT_MS = 2 * 24 * 3600 * 1000;

export const withProvinceInfo = (
  context: BattleLogContext,
  key: string,
  info: ProvinceInformation,
): BattleLogContext => {
  const entries = Object.entries({ ...context.provinceInfo, [key]: info })
    .sort(([, a], [, b]) => b.at - a.at)
    .slice(0, PROVINCE_INFO_KEPT);
  return { ...context, provinceInfo: Object.fromEntries(entries) };
};

export const withPending = (context: BattleLogContext, pending: PendingBattle, now: number): BattleLogContext => {
  const kept = Object.entries(context.pending ?? {}).filter(([, p]) => now - p.seenAt < PENDING_KEPT_MS);
  return { ...context, pending: { ...Object.fromEntries(kept), [String(pending.battleId)]: pending } };
};

export const withoutPending = (context: BattleLogContext, battleId: number): BattleLogContext => {
  const { [String(battleId)]: _, ...rest } = context.pending ?? {};
  return { ...context, pending: rest };
};

// ---------------------------------------------------------------------------------------------

export const outcomeOf = (state: BattleStateVO | undefined): BattleOutcome | undefined => {
  if (state?.surrenderBit) return 'surrendered';
  if (state?.winnerBit === 1) return 'won';
  if (state?.winnerBit === 2) return 'lost';
  return undefined;
};

const levelOf = (unitTypeId: string) => {
  const match = /_(\d+)$/.exec(unitTypeId);
  return match ? Number(match[1]) : undefined;
};

const PLAYER_TEAM = 1;

const toUnit = (unit: BattleUnitVO): BattleUnitRecord => {
  const unitTypeId = unit.unitType?.unitTypeId ?? '?';
  const record: BattleUnitRecord = {
    slot: unit.unitId ?? 0,
    unitTypeId,
    name: unit.unitType?.name,
    unitClass: unit.unitType?.unitClass,
    level: levelOf(unitTypeId),
    race: unit.unitType?.race,
    start: unit.startAmountOfUnits ?? 0,
    end: unit.amountOfUnits ?? 0,
    healed: unit.amountOfHealedUnits ?? 0,
    hitpoints: unit.startHitpoints,
    baseHitpoints: unit.unitType?.hitpoints,
    baseDamage: unit.unitType?.baseDamage,
  };
  return Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined)) as unknown as BattleUnitRecord;
};

/**
 * Both armies of a finished fight or wave. Between spire waves the game numbers the player's squads
 * afresh, and each wave starts from what the one before left standing.
 */
export const armiesOf = (state: BattleStateVO | undefined) => {
  const units = state?.unitsOrder ?? [];
  const player = units
    .filter((u) => u.teamFlag === PLAYER_TEAM)
    .map((u) => toUnit(u))
    .sort((a, b) => b.slot - a.slot);
  const enemy = units
    .filter((u) => u.teamFlag !== PLAYER_TEAM)
    .map((u) => toUnit(u))
    .sort((a, b) => b.slot - a.slot);
  const squadSize = Math.max(0, ...units.filter((u) => u.teamFlag === PLAYER_TEAM).map((u) => u.clusterSize ?? 0));
  return { player, enemy, squadSize: squadSize || undefined };
};

/**
 * A fight taken for the tournament's but paid without tournament points was a world map fight in
 * the same province: the tournament's provinces are the world map's own. The payment settles it,
 * where what the game said before the fight could only suggest it.
 */
export const withKindFromRewards = (record: BattleRecord): BattleRecord => {
  if (
    record.kind !== 'tournament' ||
    !record.rewards?.length ||
    record.rewards.some((r) => r.type === TOURNAMENT_POINTS) ||
    record.r === undefined ||
    record.q === undefined
  ) {
    return record;
  }
  const { tournament: _, ...rest } = record;
  return { ...rest, kind: 'worldMap', worldMap: { good: goodAt(record.r, record.q) } };
};

const pointsIn = (rewards: RewardVO[] | undefined) =>
  (rewards ?? []).filter((r) => r.type === TOURNAMENT_POINTS).reduce((sum, r) => sum + (r.amount ?? 0), 0);

/**
 * A tournament fight's points as the answer lists them: the encounter's and the province round's
 * apart. The two are kept apart because the score the game credits is not always their sum.
 */
export const withTournamentPoints = (
  record: BattleRecord,
  result: EncounterResultVO | undefined,
  fellowshipTotal: number | undefined,
): BattleRecord => {
  if (!record.tournament || !result) {
    return record;
  }
  const encounterPoints = pointsIn(result.encounterRewards);
  const provincePoints = pointsIn(result.provinceRewards);
  const split = encounterPoints || provincePoints;
  // Only the province round's points go to the player's score (measured 2026-12-08: a fight listed
  // at 31 + 47 raised the fellowship overview's score by 47), so the reward is those alone.
  const rewards = split
    ? record.rewards?.flatMap((r) =>
        r.type !== TOURNAMENT_POINTS ? [r] : provincePoints ? [{ ...r, amount: provincePoints }] : [],
      )
    : record.rewards;
  return {
    ...record,
    ...(rewards ? { rewards } : {}),
    tournament: {
      ...record.tournament,
      ...(encounterPoints || provincePoints ? { encounterPoints, provincePoints } : {}),
      ...(fellowshipTotal !== undefined ? { fellowshipTotal } : {}),
    },
  };
};

/**
 * A tournament fight recorded with its points split but its reward still the sum of both, as the
 * build before this rule recorded them, with the reward put right: the round's points alone.
 */
export const withCreditedPoints = (record: BattleRecord): BattleRecord => {
  const t = record.tournament;
  if (!t || t.provincePoints === undefined || t.encounterPoints === undefined) {
    return record;
  }
  const both = t.encounterPoints + t.provincePoints;
  const rewards = record.rewards?.flatMap((r) =>
    r.type !== TOURNAMENT_POINTS || r.amount !== both || !t.encounterPoints
      ? [r]
      : t.provincePoints
        ? [{ ...r, amount: t.provincePoints }]
        : [],
  );
  return rewards ? { ...record, rewards } : record;
};

/** The fellowship's tournament score in a batch of answers, when the game sent it. */
export const fellowshipTotalIn = (data: unknown): number | undefined => {
  const value = typeof data === 'number' ? data : (data as { points?: unknown } | undefined)?.points;
  return typeof value === 'number' ? value : undefined;
};

export const rewardsOf = (result: EncounterResultVO | undefined): BattleReward[] | undefined => {
  if (!result) return undefined;
  const all = [...(result.encounterRewards ?? []), ...(result.provinceRewards ?? [])];
  const byKey = new Map<string, BattleReward>();
  for (const reward of all) {
    if (!reward.type) continue;
    const key = `${reward.type}|${reward.subType ?? ''}`;
    const current = byKey.get(key);
    if (current) {
      current.amount += reward.amount ?? 0;
    } else {
      byKey.set(key, {
        type: reward.type,
        ...(reward.subType ? { subType: reward.subType } : {}),
        amount: reward.amount ?? 0,
      });
    }
  }
  return [...byKey.values()];
};

export const reviveCostOf = (costs: Record<string, number | string> | undefined) => {
  const total = Object.entries(costs ?? {})
    .filter(([key]) => key !== '__class__')
    .reduce((sum, [, v]) => sum + (typeof v === 'number' ? v : 0), 0);
  return total || undefined;
};

/** Whether a province fight was in the tournament, from what its own answers and the saved context say. */
export const isTournamentFight = (
  context: BattleLogContext,
  r: number,
  q: number,
  batchHasTournament: boolean,
  worldMapIncomplete: Record<string, number> | undefined,
) => {
  const key = hexKey(r, q);
  if (batchHasTournament) return true;
  if (context.provinceInfo?.[key]) return context.provinceInfo[key].tournament;
  if (worldMapIncomplete && key in worldMapIncomplete) return false;
  return !!context.tournamentProvinces?.[key];
};

export interface TournamentLookup {
  context: BattleLogContext;
  r: number;
  q: number;
  /** The province as the fight's own answers left it, a round further on. */
  after?: TournamentProvinceState;
  runningGood?: string;
}

export const tournamentCircumstance = ({
  context,
  r,
  q,
  after,
  runningGood,
}: TournamentLookup): TournamentCircumstance => {
  const key = hexKey(r, q);
  const before = context.tournamentProvinces?.[key];
  const info = context.provinceInfo?.[key];
  const round = before ? (before.level ?? 0) + 1 : after?.level;
  const circumstance: TournamentCircumstance = {
    good: info?.good ?? runningGood,
    province: before?.number ?? after?.number,
    round: round || undefined,
    basePoints: info?.basePoints ?? before?.basePoints,
  };
  return Object.fromEntries(Object.entries(circumstance).filter(([, v]) => v !== undefined));
};

export interface RecordInput {
  result: BattleResultVO;
  at: number;
  kind: BattleKind;
  mode: BattleMode;
  /** Overrides what the state says, for a surrender whose answer does not say it. */
  outcome?: BattleOutcome;
  startedAt?: number;
  r?: number;
  q?: number;
  encounterIndex?: number;
  tournament?: TournamentCircumstance;
  worldMap?: WorldMapCircumstance;
  spire?: SpireCircumstance;
  boostsFor: (unitTypeIds: string[]) => BattleBoost[];
  chapter?: number;
  playerSquadSize?: number;
  /** Absent while the game has yet to pay the fight; empty when it paid nothing. */
  rewards?: BattleReward[];
}

/** A log record for a finished fight or wave, or undefined when the answer has not ended one. */
export const buildRecord = (input: RecordInput): BattleRecord | undefined => {
  const { result } = input;
  const outcome = input.outcome ?? outcomeOf(result.state);
  if (!outcome || result.battleId === undefined) {
    return undefined;
  }
  const { player, enemy, squadSize } = armiesOf(result.state);
  const wave = result.completedWave || 1;
  const record: BattleRecord = {
    id: `${result.battleId}:${wave}`,
    battleId: result.battleId,
    at: input.at,
    startedAt: input.startedAt,
    kind: input.kind,
    mode: input.mode,
    outcome,
    wave,
    totalWaves: result.totalWaves || 1,
    rounds: result.state?.round,
    r: input.r,
    q: input.q,
    encounterIndex: input.encounterIndex,
    tournament: input.tournament,
    worldMap: input.worldMap,
    spire: input.spire,
    playerSquadSize: squadSize ?? input.playerSquadSize,
    chapter: input.chapter,
    player,
    enemy,
    boosts: input.boostsFor([...new Set(player.map((u) => u.unitTypeId))]),
    rewards: input.rewards,
    reviveCost: reviveCostOf(result.reviveCosts),
  };
  return Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined)) as unknown as BattleRecord;
};
