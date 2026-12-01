import { SeasonalEvent } from '../model/seasonalEvent';
import { TournyProvinceInformation } from '../model/tourny/provinceInformation';
import { TournyProvince } from '../model/tourny/provincesOverview';

export interface TournyData {
  /**
   * The tournament the provinces below belong to, by `SeasonalEvent.eventId`. Absent on data kept
   * from before this was recorded, which is then taken to belong to no tournament in particular.
   */
  eventId?: number;
  provincesOverview: TournyProvince[];
  /** Keyed `${r},${q}`. Only holds provinces the player has opened on the tournament map. */
  provinceInformation: Record<string, TournyProvinceInformation>;
}

/**
 * The three responses arrive in any order, so whichever lands first has to start from this
 * rather than assume the overview came in already.
 */
export const emptyTournyData = (eventId?: number): TournyData => ({
  eventId,
  provincesOverview: [],
  provinceInformation: {},
});

/** The tournament in play, by event id, as the account's seasonal events report it. */
export const runningTournamentId = (events: SeasonalEvent[] | undefined): number | undefined =>
  events?.find((event) => event.type === 'tournament' && (event.state === 'running' || event.state === 'new'))?.eventId;

/**
 * The province data to build on for the tournament in play. Data left from another tournament
 * describes a map that is gone - the provinces start over with each tournament - so it is dropped
 * rather than shown until the player next opens the world map. With no tournament in play the
 * data is kept: the last one's map is still the latest there is.
 */
export const tournyDataFor = (stored: TournyData | undefined, eventId: number | undefined): TournyData => {
  if (eventId === undefined) {
    return stored ?? emptyTournyData();
  }
  return stored?.eventId === eventId ? stored : emptyTournyData(eventId);
};
