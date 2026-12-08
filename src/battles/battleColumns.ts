import {
  BattleRecord,
  BattleReward,
  BattleUnitRecord,
  boostFor,
  BoostSource,
  fightHealthBoost,
  HEALTH,
  STRENGTH,
  TOURNAMENT_POINTS,
  unitsKilled,
  unitsLost,
} from './battleRecord';
import { eventDays, eventLabel, eventNameDays, eventStart } from './battleWeeks';

/*
 * The battle log's table, as data: every column says how to get its value from a record and what
 * kind of value it is, and the filters, the sorting and the CSV export all work from that alone.
 */

/** `multi` is a column a fight has several values in, such as the troop types it fielded. */
export type ColumnType = 'text' | 'enum' | 'number' | 'date' | 'multi';

export type CellValue = string | number | string[] | undefined;

/** The names the game's ids are shown by, loaded once by the page. */
export interface LabelContext {
  goodsNames: Record<string, string>;
  buildingNames: Record<string, string>;
  /** What "this week" is reckoned from; the time of reading when absent. */
  now?: number;
}

export const NO_LABELS: LabelContext = { goodsNames: {}, buildingNames: {} };

export interface BattleColumn {
  key: string;
  label: string;
  /** The table's heading, when the label is broken over lines there to keep the column narrow. */
  heading?: string;
  type: ColumnType;
  value: (record: BattleRecord, labels: LabelContext) => CellValue;
  /** How the value is written in the table and the CSV, when not as it is. */
  format?: (record: BattleRecord, labels: LabelContext) => string;
  /** Shown before the viewer picks their own columns. */
  defaultVisible?: boolean;
  /**
   * For a column whose values have an order of their own, such as weeks: what it is sorted by, and
   * its values listed by in the filter, biggest first.
   */
  rank?: (record: BattleRecord) => number | undefined;
  /** Said beside a value in the filter's list, when the value alone does not say enough. */
  describe?: (value: string, labels: LabelContext) => string | undefined;
}

export const KIND_LABELS: Record<BattleRecord['kind'], string> = {
  tournament: 'Tournament',
  worldMap: 'World Map',
  spire: 'Spire',
};

export const MODE_LABELS: Record<BattleRecord['mode'], string> = {
  instant: 'Instant',
  auto: 'Auto',
  manual: 'Manual',
};

export const OUTCOME_LABELS: Record<BattleRecord['outcome'], string> = {
  won: 'Won',
  lost: 'Lost',
  surrendered: 'Surrendered',
};

export const CLASS_LABELS: Record<string, string> = {
  light_melee: 'Light melee',
  light_ranged: 'Light ranged',
  heavy_melee: 'Heavy melee',
  heavy_ranged: 'Heavy ranged',
  mage: 'Mage',
};

export const SOURCE_LABELS: Record<BoostSource, string> = {
  ancient_wonder: 'Ancient Wonder',
  expiring: 'Expiring building',
  potion: 'Potion',
  spire: 'Spire',
  building: 'Building',
  other: 'Other',
};

const humanise = (id: string) => {
  const words = id.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const unitName = (unit: BattleUnitRecord) => unit.name || unit.unitTypeId;
export const className = (unitClass: string | undefined) =>
  unitClass ? (CLASS_LABELS[unitClass] ?? humanise(unitClass)) : '';
export const goodLabel = (labels: LabelContext, good: string | undefined) =>
  good ? labels.goodsNames[good] || humanise(good) : undefined;
export const buildingLabel = (labels: LabelContext, id: string | undefined) =>
  id ? labels.buildingNames[id] || id : undefined;
export const rewardLabel = (labels: LabelContext, reward: Pick<BattleReward, 'type' | 'subType'>) => {
  // The game files ranking points under a "global" subtype, which says nothing to the player.
  if (reward.type === 'ranking' && (!reward.subType || reward.subType === 'global')) return 'Ranking points';
  // What a fight's answer lists, which can be more than the score the game credits; said so by the name.
  if (reward.type === TOURNAMENT_POINTS) return 'Tournament points';
  return reward.subType
    ? `${humanise(reward.type)}: ${labels.goodsNames[reward.subType] || humanise(reward.subType)}`
    : humanise(reward.type);
};

/** Why the tournament points the log adds up are not the player's score, for a tooltip beside them. */
export const TOURNAMENT_POINTS_NOTE =
  "Only the province round's points go to your tournament score; the points the game also lists for the encounter itself do not. A fight's details show both.";

/** A tournament fight recorded before the encounter's points were told apart, so its points count them too. */
export const pointsUnsplit = (record: BattleRecord) =>
  !!record.tournament &&
  record.tournament.provincePoints === undefined &&
  !!record.rewards?.some((r) => r.type === TOURNAMENT_POINTS);

/** Signed coordinates written with a real minus sign, as the game's own labels are. */
const signed = (n: number) => (n < 0 ? `−${-n}` : String(n));

/** Where a fight was, as its parts: the place first, then the encounter, round or wave. */
export const circumstanceParts = (record: BattleRecord): string[] => {
  const parts: string[] = [];
  if (record.kind === 'tournament') {
    const t = record.tournament;
    if (t?.province !== undefined) parts.push(`Province ${t.province}`);
    if (t?.round !== undefined) parts.push(`round ${t.round}`);
  } else if (record.kind === 'spire') {
    const s = record.spire;
    if (s?.floor !== undefined) parts.push(`Floor ${s.floor}`);
    if (s) parts.push(`point ${s.pointId}`);
    parts.push(`wave ${record.wave}/${record.totalWaves}`);
  } else {
    parts.push(
      record.r !== undefined && record.q !== undefined
        ? `World map ${signed(record.r)},${signed(record.q)}`
        : 'World map',
    );
    if (record.encounterIndex !== undefined) parts.push(`encounter ${record.encounterIndex}`);
  }
  if (!parts.length) return [KIND_LABELS[record.kind]];
  parts[0] = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  return parts;
};

export const circumstanceText = (record: BattleRecord) => circumstanceParts(record).join(' · ');

const sum = (units: BattleUnitRecord[], figure: (u: BattleUnitRecord) => number) =>
  units.reduce((total, unit) => total + figure(unit), 0);
const distinct = (values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => !!v))];
const percent = (fraction: number) => Math.round(fraction * 1000) / 10;
const maxOf = (values: (number | undefined)[]) => {
  const present = values.filter((v): v is number => v !== undefined);
  return present.length ? Math.max(...present) : undefined;
};

export const sentOf = (record: BattleRecord) => sum(record.player, (u) => u.start);
export const lostOf = (record: BattleRecord) => sum(record.player, unitsLost);
/** Units lost as a percentage of those sent, after the healing. */
export const lossPercent = (record: BattleRecord) => {
  const sent = sentOf(record);
  return sent ? percent(lostOf(record) / sent) : undefined;
};

export const enemySentOf = (record: BattleRecord) => sum(record.enemy, (u) => u.start);
export const enemyLostOf = (record: BattleRecord) => sum(record.enemy, unitsLost);
/** The enemy's units lost as a percentage of those it fielded. */
export const enemyLossPercent = (record: BattleRecord) => {
  const sent = enemySentOf(record);
  return sent ? percent(enemyLostOf(record) / sent) : undefined;
};

/** The biggest listed boost of one action reaching any of the player's units, as a percentage. */
const maxListedBoost = (record: BattleRecord, action: string) =>
  record.player.length
    ? percent(Math.max(...record.player.map((u) => boostFor(record, action, u.unitTypeId))))
    : undefined;

export const boostName = (labels: LabelContext, boost: BattleRecord['boosts'][number]) =>
  boost.name || buildingLabel(labels, boost.origin) || humanise(boost.action);

/** Boosts are written with their sign; losses are not, since a plus would read as a gain. */
const formatPercent = (value: number | undefined, signed: boolean) =>
  value === undefined ? '' : `${signed && value > 0 ? '+' : ''}${value}%`;
const percentColumn = (
  key: string,
  label: string,
  value: (record: BattleRecord) => number | undefined,
  { signed = false, defaultVisible, heading }: { signed?: boolean; defaultVisible?: boolean; heading?: string } = {},
): BattleColumn => ({
  key,
  label,
  heading,
  type: 'number',
  value,
  format: (record) => formatPercent(value(record), signed),
  defaultVisible,
});

export const BATTLE_COLUMNS: BattleColumn[] = [
  {
    key: 'at',
    label: 'Date',
    type: 'date',
    value: (r) => r.at,
    format: (r) => new Date(r.at).toLocaleString(),
    defaultVisible: true,
  },
  {
    key: 'event',
    label: 'Tournament/Spire',
    type: 'enum',
    value: (r, labels) => eventLabel(r, labels.now ?? Date.now()),
    // The table and the CSV show only the days: the Kind column says which, and "this" would go
    // stale in a file. The filter names them in full.
    format: (r) => eventDays(r) ?? '',
    describe: (value, labels) => eventNameDays(value, labels.now ?? Date.now()),
    rank: eventStart,
  },
  { key: 'kind', label: 'Kind', type: 'enum', value: (r) => KIND_LABELS[r.kind], defaultVisible: true },
  { key: 'mode', label: 'Mode', type: 'enum', value: (r) => MODE_LABELS[r.mode], defaultVisible: true },
  { key: 'outcome', label: 'Outcome', type: 'enum', value: (r) => OUTCOME_LABELS[r.outcome], defaultVisible: true },
  { key: 'circumstance', label: 'Where', type: 'text', value: circumstanceText, defaultVisible: true },
  {
    key: 'good',
    label: 'Good',
    type: 'enum',
    value: (r, labels) => goodLabel(labels, r.tournament?.good ?? r.worldMap?.good),
  },
  { key: 'province', label: 'Province', type: 'number', value: (r) => r.tournament?.province },
  { key: 'round', label: 'Round', type: 'number', value: (r) => r.tournament?.round },
  { key: 'encounter', label: 'Encounter', type: 'number', value: (r) => r.encounterIndex },
  { key: 'floor', label: 'Spire floor', type: 'number', value: (r) => r.spire?.floor },
  { key: 'point', label: 'Spire point', type: 'number', value: (r) => r.spire?.pointId },
  { key: 'wave', label: 'Wave', type: 'number', value: (r) => r.wave },
  { key: 'rounds', label: 'Fight rounds', type: 'number', value: (r) => r.rounds },
  {
    key: 'troopTypes',
    label: 'Troops',
    type: 'multi',
    value: (r) => distinct(r.player.map(unitName)),
    defaultVisible: true,
  },
  {
    key: 'troopClasses',
    label: 'Troop classes',
    type: 'multi',
    value: (r) => distinct(r.player.map((u) => className(u.unitClass))),
  },
  {
    key: 'troopLevels',
    label: 'Troop levels',
    type: 'multi',
    value: (r) => distinct(r.player.map((u) => (u.level === undefined ? undefined : String(u.level)))),
  },
  {
    key: 'enemyTypes',
    label: 'Enemies',
    type: 'multi',
    value: (r) => distinct(r.enemy.map(unitName)),
    defaultVisible: true,
  },
  {
    key: 'enemyClasses',
    label: 'Enemy classes',
    type: 'multi',
    value: (r) => distinct(r.enemy.map((u) => className(u.unitClass))),
  },
  { key: 'sent', label: 'Units sent', type: 'number', value: sentOf, defaultVisible: true },
  { key: 'killed', label: 'Your dead', type: 'number', value: (r) => sum(r.player, unitsKilled) },
  { key: 'healed', label: 'Healed', type: 'number', value: (r) => sum(r.player, (u) => u.healed) },
  { key: 'lost', label: 'You lost', type: 'number', value: lostOf, defaultVisible: true },
  percentColumn('lossPercent', 'Your loss %', lossPercent, { defaultVisible: true }),
  {
    key: 'enemyUnits',
    label: 'Enemy units',
    heading: 'Enemy\nunits',
    type: 'number',
    value: enemySentOf,
    defaultVisible: true,
  },
  {
    key: 'enemyKilled',
    label: 'Enemy lost',
    heading: 'Enemy\nlost',
    type: 'number',
    value: enemyLostOf,
    defaultVisible: true,
  },
  percentColumn('enemyLossPercent', 'Enemy loss %', enemyLossPercent),
  {
    key: 'boosts',
    label: 'Boosts',
    type: 'multi',
    value: (r, labels) => distinct(r.boosts.map((b) => boostName(labels, b))),
  },
  {
    key: 'boostSources',
    label: 'Boost sources',
    type: 'multi',
    value: (r) => distinct(r.boosts.map((b) => SOURCE_LABELS[b.source] ?? b.source)),
  },
  percentColumn('attackBoost', 'Attack boost', (r) => maxListedBoost(r, STRENGTH), {
    signed: true,
    defaultVisible: true,
    heading: 'Attack\nboost',
  }),
  percentColumn('hpBoost', 'HP boost (listed)', (r) => maxListedBoost(r, HEALTH), {
    signed: true,
    heading: 'HP boost\n(listed)',
  }),
  percentColumn(
    'observedHp',
    'HP boost (observed)',
    (r) => {
      const observed = maxOf(r.player.map((u) => fightHealthBoost(r, u)?.value));
      return observed === undefined ? undefined : percent(observed);
    },
    { signed: true, defaultVisible: true, heading: 'HP boost\n(observed)' },
  ),
  {
    key: 'rewards',
    label: 'Rewards',
    type: 'multi',
    value: (r, labels) => distinct((r.rewards ?? []).map((reward) => rewardLabel(labels, reward))),
    format: (r, labels) =>
      (r.rewards ?? []).map((reward) => `${reward.amount.toLocaleString()} ${rewardLabel(labels, reward)}`).join(', '),
    defaultVisible: true,
  },
  { key: 'reviveCost', label: 'Revive cost', type: 'number', value: (r) => r.reviveCost },
  { key: 'squadSize', label: 'Squad size', type: 'number', value: (r) => r.playerSquadSize },
  { key: 'chapter', label: 'Chapter', type: 'number', value: (r) => r.chapter },
  { key: 'battleId', label: 'Battle id', type: 'number', value: (r) => r.battleId },
];

export const columnByKey = (key: string) => BATTLE_COLUMNS.find((c) => c.key === key);

export const DEFAULT_VISIBLE = BATTLE_COLUMNS.filter((c) => c.defaultVisible).map((c) => c.key);

export const isNumericColumn = (column: BattleColumn) => column.type === 'number' || column.type === 'date';

export const formatCell = (column: BattleColumn, record: BattleRecord, labels: LabelContext) => {
  if (column.format) return column.format(record, labels);
  const value = column.value(record, labels);
  if (value === undefined) return '';
  if (Array.isArray(value)) return value.join(', ');
  return typeof value === 'number' ? value.toLocaleString() : value;
};

// ---------------------------------------------------------------------------------------------
// Filters
// ---------------------------------------------------------------------------------------------

/**
 * A filter on one column. Values pick enum and multi columns: an enum matches any of them, a
 * multi column any of them, or all of them when `all` is set. A range is inclusive and, for
 * dates, in epoch ms.
 */
export type ColumnFilter =
  | { type: 'text'; text: string }
  | { type: 'values'; values: string[]; all?: boolean }
  | { type: 'range'; min?: number; max?: number };

export type Filters = Record<string, ColumnFilter>;

/** Which column the table is sorted by, and which way. */
export interface BattleSort {
  key: string;
  ascending: boolean;
}

/** Newest first. */
export const DEFAULT_SORT: BattleSort = { key: 'at', ascending: false };

export const isFilterActive = (filter: ColumnFilter | undefined) => {
  if (!filter) return false;
  switch (filter.type) {
    case 'text':
      return filter.text.trim() !== '';
    case 'values':
      return filter.values.length > 0;
    case 'range':
      return filter.min !== undefined || filter.max !== undefined;
  }
};

export const activeFilters = (filters: Filters) =>
  Object.entries(filters).filter(([key, filter]) => columnByKey(key) && isFilterActive(filter));

export const matchesFilter = (
  column: BattleColumn,
  filter: ColumnFilter,
  record: BattleRecord,
  labels: LabelContext,
) => {
  const value = column.value(record, labels);
  switch (filter.type) {
    case 'text': {
      const text = formatCell(column, record, labels).toLowerCase();
      return text.includes(filter.text.trim().toLowerCase());
    }
    case 'values': {
      const have = Array.isArray(value) ? value : value === undefined ? [] : [String(value)];
      return filter.all ? filter.values.every((v) => have.includes(v)) : filter.values.some((v) => have.includes(v));
    }
    case 'range':
      // A fight without the figure is out as soon as a bound is asked for.
      return (
        typeof value === 'number' &&
        (filter.min === undefined || value >= filter.min) &&
        (filter.max === undefined || value <= filter.max)
      );
  }
};

export const filterRecords = (records: BattleRecord[], filters: Filters, labels: LabelContext) => {
  const active = activeFilters(filters).map(([key, filter]) => [columnByKey(key)!, filter] as const);
  return active.length
    ? records.filter((record) => active.every(([column, filter]) => matchesFilter(column, filter, record, labels)))
    : records;
};

/** The values an enum or multi column has in these records, with how many records have each. */
export const valuesPresent = (records: BattleRecord[], column: BattleColumn, labels: LabelContext) => {
  const counts = new Map<string, number>();
  const ranks = new Map<string, number>();
  for (const record of records) {
    const value = column.value(record, labels);
    const values = Array.isArray(value) ? value : value === undefined ? [] : [String(value)];
    for (const v of values) {
      counts.set(v, (counts.get(v) ?? 0) + 1);
      const rank = column.rank?.(record);
      if (rank !== undefined) ranks.set(v, Math.max(ranks.get(v) ?? -Infinity, rank));
    }
  }
  return [...counts.entries()]
    .sort(([a], [b]) => (ranks.get(b) ?? 0) - (ranks.get(a) ?? 0) || a.localeCompare(b, undefined, { numeric: true }))
    .map(([value, count]) => ({ value, count }));
};

// ---------------------------------------------------------------------------------------------
// Sorting and export
// ---------------------------------------------------------------------------------------------

/** Sorted by one column, fights without a value last either way up, then by date. */
export const sortRecords = (records: BattleRecord[], key: string, ascending: boolean, labels: LabelContext) => {
  const column = columnByKey(key) ?? BATTLE_COLUMNS[0];
  const direction = ascending ? 1 : -1;
  const keyed = records.map((record) => {
    const value = column.rank ? column.rank(record) : column.value(record, labels);
    return { record, value: Array.isArray(value) ? value.join(', ') || undefined : value };
  });
  keyed.sort((a, b) => {
    if (a.value === undefined || b.value === undefined) {
      if (a.value !== b.value) return a.value === undefined ? 1 : -1;
    } else {
      const order =
        typeof a.value === 'number' && typeof b.value === 'number'
          ? a.value - b.value
          : String(a.value).localeCompare(String(b.value), undefined, { numeric: true });
      if (order) return order * direction;
    }
    return (a.record.at - b.record.at) * direction;
  });
  return keyed.map((k) => k.record);
};

const csvField = (text: string) => (/[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);

/** One line per fight, with every column; numbers are written plainly so a spreadsheet reads them. */
export const toCsv = (records: BattleRecord[], labels: LabelContext, columns = BATTLE_COLUMNS) => {
  const lines = [columns.map((c) => csvField(c.label)).join(',')];
  for (const record of records) {
    lines.push(
      columns
        .map((column) => {
          const value = column.value(record, labels);
          if (column.type === 'date') return typeof value === 'number' ? new Date(value).toISOString() : '';
          if (column.type === 'number') return value === undefined ? '' : String(value);
          if (column.key === 'rewards') return csvField(formatCell(column, record, labels));
          return csvField(Array.isArray(value) ? value.join('; ') : String(value ?? ''));
        })
        .join(','),
    );
  }
  return lines.join('\r\n') + '\r\n';
};
