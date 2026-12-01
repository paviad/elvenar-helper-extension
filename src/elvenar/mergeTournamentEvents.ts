import { SeasonalEvent } from '../model/seasonalEvent';

/**
 * Folds the tournament events of a `SeasonalEventsService/getEvents` push into the ones the city
 * data was loaded with.
 *
 * The game treats the push as an update, not a full list: each event in it replaces the one with
 * the same `eventId` and the rest stay. A tournament that starts while the game is open arrives
 * only this way, so without it the new tournament shows up only after the next reload.
 *
 * `remainingTime` in the stored events counts from `readAt`, the time the city data was written,
 * which is when the views measure it from. A pushed event counts from `now`, so its time is moved
 * back to `readAt` to keep one clock for all of them. Pushed events go first, so a fresh `running`
 * one wins over a stale one the push did not mention.
 */
export const mergeTournamentEvents = (
  stored: SeasonalEvent[] | undefined,
  pushed: SeasonalEvent[],
  readAt: number | undefined,
  now: number,
): SeasonalEvent[] => {
  const fresh = pushed
    .filter((event) => event.type === 'tournament')
    .map((event) =>
      event.remainingTime !== undefined && readAt !== undefined
        ? { ...event, remainingTime: event.remainingTime + Math.max(0, now - readAt) / 1000 }
        : event,
    );
  const freshIds = new Set(fresh.map((event) => event.eventId));
  return [...fresh, ...(stored || []).filter((event) => !freshIds.has(event.eventId))];
};
