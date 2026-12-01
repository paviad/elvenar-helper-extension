import { SeasonalEvent } from '../model/seasonalEvent';
import { TournyProvince } from '../model/tourny/provincesOverview';
import { emptyTournyData, runningTournamentId, TournyData, tournyDataFor } from './tournyData';

const event = (eventId: number, state: string, type = 'tournament') =>
  ({ __class__: 'SeasonalEventVO', eventId, type, subType: 'elixir', name: 'Elixir', state }) as SeasonalEvent;

const withProvince = (eventId?: number): TournyData => ({
  eventId,
  provincesOverview: [{ r: 1, q: 2, level: 3 } as unknown as TournyProvince],
  provinceInformation: {},
});

describe('runningTournamentId', () => {
  it('names the tournament that is running or has just started', () => {
    expect(runningTournamentId([event(1, 'last'), event(2, 'running')])).toBe(2);
    expect(runningTournamentId([event(1, 'last'), event(2, 'new')])).toBe(2);
  });

  it('names none between tournaments or for other events', () => {
    expect(runningTournamentId([event(1, 'last'), event(2, 'coming')])).toBeUndefined();
    expect(runningTournamentId([event(3, 'running', 'spireEvent')])).toBeUndefined();
    expect(runningTournamentId(undefined)).toBeUndefined();
  });
});

describe('tournyDataFor', () => {
  it('keeps the provinces of the tournament in play', () => {
    const stored = withProvince(2);
    expect(tournyDataFor(stored, 2)).toBe(stored);
  });

  it('drops the provinces of an earlier tournament', () => {
    expect(tournyDataFor(withProvince(1), 2)).toEqual(emptyTournyData(2));
  });

  it('drops provinces kept from before the tournament was recorded', () => {
    expect(tournyDataFor(withProvince(), 2)).toEqual(emptyTournyData(2));
  });

  it('keeps whatever there is while no tournament is in play', () => {
    const stored = withProvince(1);
    expect(tournyDataFor(stored, undefined)).toBe(stored);
    expect(tournyDataFor(undefined, undefined)).toEqual(emptyTournyData());
  });
});
