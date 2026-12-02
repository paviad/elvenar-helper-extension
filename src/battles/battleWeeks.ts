import { BattleRecord } from './battleRecord';

/*
 * Which tournament or spire a fight belongs to. A tournament runs from Tuesday to Saturday and a
 * spire from Sunday to Friday, each week. Their weeks are cut where nothing of theirs runs: a
 * tournament's at Monday 00:00 UTC, a spire's at Saturday 12:00 UTC. Each cut is a day or more from
 * the nearest start or end, so the hour an event starts, and the player's time zone, do not move a
 * fight to another week. World map fights belong to neither, and are filtered by their date.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/** 5 January 1970 was a Monday, and 3 January a Saturday. */
const MONDAY_UTC = 4 * DAY;
const SATURDAY_NOON_UTC = 2 * DAY + 12 * HOUR;

type EventKind = 'tournament' | 'spire';

const isEvent = (kind: BattleRecord['kind']): kind is EventKind => kind === 'tournament' || kind === 'spire';

const weekStartOf = (kind: EventKind, at: number) => {
  const origin = kind === 'spire' ? SATURDAY_NOON_UTC : MONDAY_UTC;
  return origin + Math.floor((at - origin) / WEEK) * WEEK;
};

/** When the week of the fight's tournament or spire starts: the same for every fight of it. None for the world map. */
export const eventStart = (record: BattleRecord) =>
  isEvent(record.kind) ? weekStartOf(record.kind, record.at) : undefined;

const dayMonth = (time: number) => new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** The days the event runs in the week starting at `start`, such as "1–5 Dec". */
const daysOf = (kind: EventKind, start: number) => {
  // Taken at midday UTC, so the dates are the event's days wherever the player is.
  const [first, last, midday] = kind === 'tournament' ? [1, 5, 12 * HOUR] : [1, 6, 0];
  return `${dayMonth(start + first * DAY + midday)}–${dayMonth(start + last * DAY + midday)}`;
};

const NAMES: Record<EventKind, [string, string, string]> = {
  tournament: ['This tournament', 'Last tournament', 'Tournament'],
  spire: ['This spire', 'Last spire', 'Spire'],
};

/** The days of the fight's tournament or spire, such as "1–5 Dec". None for a world map fight. */
export const eventDays = (record: BattleRecord) =>
  isEvent(record.kind) ? daysOf(record.kind, weekStartOf(record.kind, record.at)) : undefined;

/**
 * The fight's tournament or spire, named from where `now` is: "This tournament", "Last spire", or
 * an older one with its days, "Spire (15–20 Nov)". The latest two have no days in their names, so a
 * filter saved on "This tournament" is still this week's tournament next week. None for a world
 * map fight.
 */
export const eventLabel = (record: BattleRecord, now: number) => {
  if (!isEvent(record.kind)) {
    return undefined;
  }
  const start = weekStartOf(record.kind, record.at);
  const weeksAgo = Math.round((weekStartOf(record.kind, now) - start) / WEEK);
  const [current, previous, older] = NAMES[record.kind];
  return weeksAgo <= 0 ? current : weeksAgo === 1 ? previous : `${older} (${daysOf(record.kind, start)})`;
};

/** The days a "This …" or "Last …" name stands for at `now`, to show beside it; none for an older one. */
export const eventNameDays = (name: string, now: number) => {
  for (const kind of ['tournament', 'spire'] as const) {
    const back = NAMES[kind].indexOf(name);
    if (back === 0 || back === 1) {
      return daysOf(kind, weekStartOf(kind, now) - back * WEEK);
    }
  }
  return undefined;
};
