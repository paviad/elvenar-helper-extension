import { columnByKey, formatCell, NO_LABELS, sortRecords, valuesPresent } from './battleColumns';
import { eventDays, eventLabel, eventNameDays, eventStart } from './battleWeeks';
import { makeRecord } from './testRecords';

const at = (iso: string) => Date.parse(iso);
const NOW = at('2026-12-02T12:00:00Z'); // a Wednesday, with a tournament and a spire running

const fight = (kind: 'tournament' | 'spire' | 'worldMap', iso: string, id = iso) =>
  makeRecord({ id, kind, at: at(iso) });

describe('eventStart', () => {
  it('keeps a tournament together from Tuesday to Saturday, whatever the hour', () => {
    const tuesdayEarly = eventStart(fight('tournament', '2026-12-01T00:30:00Z'));
    expect(eventStart(fight('tournament', '2026-12-05T23:30:00Z'))).toBe(tuesdayEarly);
    expect(eventStart(fight('tournament', '2026-12-08T09:00:00Z'))).not.toBe(tuesdayEarly);
  });

  it('keeps a spire together from Sunday to Friday, whatever the hour', () => {
    const sundayEarly = eventStart(fight('spire', '2026-11-29T00:30:00Z'));
    expect(eventStart(fight('spire', '2026-12-04T23:30:00Z'))).toBe(sundayEarly);
    expect(eventStart(fight('spire', '2026-12-06T09:00:00Z'))).not.toBe(sundayEarly);
    expect(eventStart(fight('spire', '2026-11-28T09:00:00Z'))).not.toBe(sundayEarly);
  });

  it('has nothing for a world map fight', () => {
    expect(eventStart(fight('worldMap', '2026-12-01T10:00:00Z'))).toBeUndefined();
  });
});

describe('eventLabel', () => {
  it('names the tournaments and spires from now, and leaves the world map out', () => {
    const label = (kind: 'tournament' | 'spire' | 'worldMap', iso: string) => eventLabel(fight(kind, iso), NOW);
    expect(label('tournament', '2026-12-01T21:58:00Z')).toBe('This tournament');
    expect(label('tournament', '2026-11-28T18:00:00Z')).toBe('Last tournament');
    expect(label('tournament', '2026-11-19T18:00:00Z')).toMatch(/^Tournament \(/);
    expect(label('spire', '2026-11-30T08:05:00Z')).toBe('This spire');
    expect(label('spire', '2026-11-27T20:00:00Z')).toBe('Last spire');
    expect(label('worldMap', '2026-11-30T01:21:00Z')).toBeUndefined();
  });
});

describe('eventNameDays', () => {
  it('gives the days the names of this and last week stand for, and nothing for older ones', () => {
    expect(eventNameDays('This tournament', NOW)).toBe(eventDays(fight('tournament', '2026-12-03T12:00:00Z')));
    expect(eventNameDays('Last spire', NOW)).toBe(eventDays(fight('spire', '2026-11-25T12:00:00Z')));
    expect(eventNameDays('Tournament (17–21 Nov)', NOW)).toBeUndefined();
  });
});

describe('the Tournament/Spire column', () => {
  const labels = { ...NO_LABELS, now: NOW };
  const records = [
    fight('tournament', '2026-11-19T18:00:00Z', 'old'),
    fight('tournament', '2026-12-01T21:58:00Z', 'this'),
    fight('worldMap', '2026-12-01T10:00:00Z', 'map'),
    fight('tournament', '2026-11-26T18:00:00Z', 'last'),
  ];
  const column = columnByKey('event')!;

  it('lists only tournaments and spires, newest first', () => {
    expect(valuesPresent(records, column, labels).map((v) => v.value.split(' (')[0])).toEqual([
      'This tournament',
      'Last tournament',
      'Tournament',
    ]);
  });

  it('shows only the days in the table, and nothing for the world map', () => {
    const [old, current, map] = records;
    expect(formatCell(column, current, labels)).toBe(eventDays(current));
    expect(formatCell(column, old, labels)).toBe(eventDays(old));
    expect(formatCell(column, current, labels)).not.toMatch(/tournament/i);
    expect(formatCell(column, map, labels)).toBe('');
  });

  it('sorts by the week, with world map fights last', () => {
    expect(sortRecords(records, 'event', false, labels).map((r) => r.id)).toEqual(['this', 'last', 'old', 'map']);
  });
});
