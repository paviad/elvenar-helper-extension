import {
  className,
  ColumnFilter,
  Filters,
  KIND_LABELS,
  LabelContext,
  pointsUnsplit,
  rewardLabel,
  unitName,
} from './battleColumns';
import { BattleRecord, BattleUnitRecord, TOURNAMENT_POINTS, unitsKilled, unitsLost } from './battleRecord';

/** Fights and units added up over a set of fights. */
export interface Tally {
  fights: number;
  won: number;
  lost: number;
  surrendered: number;
  sent: number;
  killed: number;
  healed: number;
  unitsLost: number;
  enemyUnits: number;
  enemyLost: number;
  reviveCost: number;
  /** The player's squads counted, one per slot in each fight. */
  squads: number;
  /** The enemy's squads counted. */
  enemySquads: number;
}

export interface SummaryGroup {
  key: string;
  label: string;
  tally: Tally;
  /** The filters that pick out this group's fights in the table. */
  filters?: Filters;
}

export interface RewardTotal {
  type: string;
  subType?: string;
  label: string;
  amount: number;
  fights: number;
  /** Tournament fights recorded before the encounter's points were told apart, which count them too. */
  unsplit: number;
}

export interface BattleSummary {
  total: Tally;
  rewards: RewardTotal[];
  byKind: SummaryGroup[];
  byRound: SummaryGroup[];
  bySpireWave: SummaryGroup[];
  /** Per troop type fielded, with only that type's units counted. */
  byTroopType: SummaryGroup[];
  /** Per enemy class faced, with the player's whole army counted. */
  byEnemyClass: SummaryGroup[];
  /** Per enemy unit type faced, with only that type's units and squads counted. */
  byEnemyType: SummaryGroup[];
  byDay: SummaryGroup[];
}

export const emptyTally = (): Tally => ({
  fights: 0,
  won: 0,
  lost: 0,
  surrendered: 0,
  sent: 0,
  killed: 0,
  healed: 0,
  unitsLost: 0,
  enemyUnits: 0,
  enemyLost: 0,
  reviveCost: 0,
  squads: 0,
  enemySquads: 0,
});

/** Adds one fight, counting only these of the player's units and these of the enemy's. */
const add = (
  tally: Tally,
  record: BattleRecord,
  units: BattleUnitRecord[] = record.player,
  enemy: BattleUnitRecord[] = record.enemy,
) => {
  tally.fights++;
  tally[record.outcome]++;
  for (const unit of units) {
    tally.sent += unit.start;
    tally.killed += unitsKilled(unit);
    tally.healed += unit.healed;
    tally.unitsLost += unitsLost(unit);
  }
  tally.squads += units.length;
  tally.enemyUnits += enemy.reduce((n, u) => n + u.start, 0);
  tally.enemyLost += enemy.reduce((n, u) => n + unitsLost(u), 0);
  tally.enemySquads += enemy.length;
  tally.reviveCost += record.reviveCost ?? 0;
};

/** A part's share of a whole, as a percentage to one decimal. */
export const sharePercent = (part: number, whole: number) =>
  whole ? Math.round((part / whole) * 1000) / 10 : undefined;

export const winPercent = (tally: Tally) =>
  tally.fights ? Math.round((tally.won / tally.fights) * 1000) / 10 : undefined;
export const lossPercentOf = (tally: Tally) =>
  tally.sent ? Math.round((tally.unitsLost / tally.sent) * 1000) / 10 : undefined;

/** Groups the fights by a key, keeping the groups in the order `order` gives. */
const groupBy = (
  records: BattleRecord[],
  keysOf: (record: BattleRecord) => {
    key: string;
    label: string;
    filters?: Filters;
    units?: BattleUnitRecord[];
    enemy?: BattleUnitRecord[];
  }[],
  order: (a: SummaryGroup, b: SummaryGroup) => number,
) => {
  const groups = new Map<string, SummaryGroup>();
  for (const record of records) {
    for (const { key, label, filters, units, enemy } of keysOf(record)) {
      let group = groups.get(key);
      if (!group) {
        group = { key, label, filters, tally: emptyTally() };
        groups.set(key, group);
      }
      add(group.tally, record, units, enemy);
    }
  }
  return [...groups.values()].sort(order);
};

const valuesFilter = (value: string): ColumnFilter => ({ type: 'values', values: [value] });
const exactly = (n: number): ColumnFilter => ({ type: 'range', min: n, max: n });
const byKeyNumber = (a: SummaryGroup, b: SummaryGroup) => a.key.localeCompare(b.key, undefined, { numeric: true });
const byFightsDown = (a: SummaryGroup, b: SummaryGroup) =>
  b.tally.fights - a.tally.fights || a.label.localeCompare(b.label);

/** The local day a fight was fought on, as `YYYY-MM-DD`. */
export const dayOf = (at: number) => {
  const date = new Date(at);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const dayRange = (day: string): ColumnFilter => {
  const [y, m, d] = day.split('-').map(Number);
  const start = new Date(y, m - 1, d).getTime();
  return { type: 'range', min: start, max: new Date(y, m - 1, d + 1).getTime() - 1 };
};

export const summarise = (records: BattleRecord[], labels: LabelContext): BattleSummary => {
  const total = emptyTally();
  const rewards = new Map<string, RewardTotal>();
  for (const record of records) {
    add(total, record);
    for (const reward of record.rewards ?? []) {
      const key = `${reward.type}|${reward.subType ?? ''}`;
      const entry = rewards.get(key) ?? {
        type: reward.type,
        subType: reward.subType,
        label: rewardLabel(labels, reward),
        amount: 0,
        fights: 0,
        unsplit: 0,
      };
      entry.amount += reward.amount;
      entry.fights++;
      if (reward.type === TOURNAMENT_POINTS && pointsUnsplit(record)) entry.unsplit++;
      rewards.set(key, entry);
    }
  }

  const kindOrder = Object.keys(KIND_LABELS);
  return {
    total,
    rewards: [...rewards.values()].sort((a, b) => a.label.localeCompare(b.label)),
    byKind: groupBy(
      records,
      (r) => [{ key: r.kind, label: KIND_LABELS[r.kind], filters: { kind: valuesFilter(KIND_LABELS[r.kind]) } }],
      (a, b) => kindOrder.indexOf(a.key) - kindOrder.indexOf(b.key),
    ),
    byRound: groupBy(
      records.filter((r) => r.kind === 'tournament' && r.tournament?.round !== undefined),
      (r) => [
        {
          key: String(r.tournament!.round),
          label: `Round ${r.tournament!.round}`,
          filters: { kind: valuesFilter(KIND_LABELS.tournament), round: exactly(r.tournament!.round!) },
        },
      ],
      byKeyNumber,
    ),
    bySpireWave: groupBy(
      records.filter((r) => r.kind === 'spire'),
      (r) => {
        const floor = r.spire?.floor;
        const filters: Filters = { kind: valuesFilter(KIND_LABELS.spire), wave: exactly(r.wave) };
        if (floor !== undefined) filters.floor = exactly(floor);
        return [
          {
            key: `${floor ?? 0}-${r.wave}`,
            label: `${floor === undefined ? 'Floor ?' : `Floor ${floor}`} · wave ${r.wave}`,
            filters,
          },
        ];
      },
      byKeyNumber,
    ),
    byTroopType: groupBy(
      records,
      (r) => {
        const byName = new Map<string, BattleUnitRecord[]>();
        for (const unit of r.player) byName.set(unitName(unit), [...(byName.get(unitName(unit)) ?? []), unit]);
        return [...byName.entries()].map(([name, units]) => ({
          key: name,
          label: name,
          units,
          filters: { troopTypes: valuesFilter(name) },
        }));
      },
      (a, b) => b.tally.squads - a.tally.squads || a.label.localeCompare(b.label),
    ),
    byEnemyClass: groupBy(
      records,
      (r) =>
        [...new Set(r.enemy.map((u) => className(u.unitClass)).filter((c) => c))].map((name) => ({
          key: name,
          label: name,
          filters: { enemyClasses: valuesFilter(name) },
        })),
      byFightsDown,
    ),
    byEnemyType: groupBy(
      records,
      (r) => {
        const byName = new Map<string, BattleUnitRecord[]>();
        for (const unit of r.enemy) byName.set(unitName(unit), [...(byName.get(unitName(unit)) ?? []), unit]);
        return [...byName.entries()].map(([name, enemy]) => ({
          key: name,
          label: name,
          units: [],
          enemy,
          filters: { enemyTypes: valuesFilter(name) },
        }));
      },
      (a, b) => b.tally.enemySquads - a.tally.enemySquads || a.label.localeCompare(b.label),
    ),
    byDay: groupBy(
      records,
      (r) => {
        const day = dayOf(r.at);
        return [{ key: day, label: day, filters: { at: dayRange(day) } }];
      },
      (a, b) => b.key.localeCompare(a.key),
    ),
  };
};
