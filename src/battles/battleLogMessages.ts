/**
 * Which of the game's requests and answers the battle log is kept from. On its own, with nothing
 * imported, because the script injected into the game page reads it to know what to pass on.
 */

/** Requests passed on with every answer in their batch, as class and method. */
export const BATTLE_LOG_REQUESTS: [requestClass: string, requestMethod: string][] = [
  ['BattlefieldService', 'instantBattle'],
  ['BattlefieldService', 'start'],
  ['BattleService', 'getBattle'],
  ['BattleService', 'submit'],
  ['BattleService', 'surrender'],
  ['BattleService', 'retreat'],
  ['SpireBattleService', 'instantBattle'],
  ['SpireBattleService', 'instantNextWave'],
  ['SpireBattleService', 'startBattle'],
  ['SpireBattleService', 'startNextWave'],
  ['SpireBattleService', 'getBattle'],
];

/**
 * Answers passed on one at a time, which nothing else asks for. The battle log also reads the
 * startup data, the effects update, the tournament overview, the province information and the
 * world map's opening, which other parts of the extension already take.
 */
export const BATTLE_LOG_RESPONSES: [requestClass: string, requestMethod: string][] = [
  ['TournamentService', 'updateAllTournamentProvinces'],
  ['TournamentService', 'updateTournamentPoints'],
  ['SpireService', 'getData'],
  ['SpireService', 'updateMap'],
];
