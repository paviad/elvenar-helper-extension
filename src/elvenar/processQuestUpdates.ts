import { ElvenarRequestResponseEntry } from '../model/elvenarRequestResponseEntry';
import { ExtensionSharedInfo } from '../model/extensionSharedInfo';
import { Quest } from '../model/quest';
import { getAccountBySessionId } from './accountStore';
import { mergeFaQuests } from './mergeFaQuests';

/**
 * Keeps the badge quests' progress in step with the game. The badge stock follows every resource
 * update, so progress left as the city load reported it would count a badge claimed since then
 * twice: once in the stock and once more in the progress that earned it.
 */
// eslint-disable-next-line @typescript-eslint/require-await
export async function processQuestUpdates(json: ElvenarRequestResponseEntry[], sharedInfo: ExtensionSharedInfo) {
  const quests = json.find((r) => r.requestClass === 'QuestService' && r.requestMethod === 'getUpdates')
    ?.responseData as Quest[] | undefined;

  if (!Array.isArray(quests)) {
    return;
  }

  const accountData = getAccountBySessionId(sharedInfo.sessionId);
  if (accountData?.cityQuery) {
    accountData.cityQuery.faRequirements = mergeFaQuests(accountData.cityQuery.faRequirements || {}, quests);
  }
}
