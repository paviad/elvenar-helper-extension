import { SeasonalEvent } from '../model/seasonalEvent';
import { mergeTournamentEvents } from './mergeTournamentEvents';

const event = (eventId: number, subType: string, state: string, remainingTime?: number, type = 'tournament') =>
  ({ __class__: 'SeasonalEventVO', eventId, type, subType, name: subType, state, remainingTime }) as SeasonalEvent;

describe('mergeTournamentEvents', () => {
  it('adds a tournament that started after the city data was loaded', () => {
    const stored = [event(1, 'gems', 'last')];
    const merged = mergeTournamentEvents(stored, [event(2, 'scrolls', 'running', 600)], 1_000_000, 1_000_000);

    expect(merged.map((e) => [e.eventId, e.state])).toEqual([
      [2, 'running'],
      [1, 'last'],
    ]);
  });

  it('replaces an event it already has and keeps the ones the push leaves out', () => {
    const stored = [event(1, 'gems', 'running', 50), event(0, 'planks', 'last')];
    const merged = mergeTournamentEvents(stored, [event(1, 'gems', 'last')], 1_000_000, 1_000_000);

    expect(merged.map((e) => [e.eventId, e.state])).toEqual([
      [1, 'last'],
      [0, 'last'],
    ]);
  });

  it('moves a pushed remaining time back to the time the city data was read', () => {
    const merged = mergeTournamentEvents([], [event(2, 'scrolls', 'running', 600)], 1_000_000, 1_060_000);

    expect(merged[0].remainingTime).toBe(660);
  });

  it('ignores events that are not tournaments', () => {
    const merged = mergeTournamentEvents([], [event(5, 'mpe_i', 'running', 10, 'multiplayerEvent')], 0, 0);

    expect(merged).toEqual([]);
  });
});
