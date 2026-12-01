import React from 'react';
import { listen } from '../chrome/messages';
import { withKindFromRewards } from './battleCapture';
import { readBattleLog } from './battleLogStore';
import { BattleRecord } from './battleRecord';

/** A burst of fights (a spire battle's waves) is read once, after the last of them. */
const REREAD_DELAY_MS = 300;

/** The account's battle log, oldest first, kept current as fights come in. Undefined while loading. */
export const useBattleLog = (accountId: string | undefined) => {
  // Kept with the account it was read for, so another city's log is never shown while this one loads.
  const [loaded, setLoaded] = React.useState<{ accountId: string; records: BattleRecord[] }>();

  React.useEffect(() => {
    if (!accountId) {
      return;
    }
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () =>
      void readBattleLog(accountId).then(
        // Fights recorded before the payment could correct their kind are corrected as they are read.
        (records) => live && setLoaded({ accountId, records: records.map(withKindFromRewards) }),
        (error: unknown) => {
          console.warn('ElvenAssist: could not read the battle log', error);
          if (live) setLoaded({ accountId, records: [] });
        },
      );
    read();
    const unsubscribe = listen('battleLogUpdated', (message) => {
      if (message.accountId !== accountId) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(read, REREAD_DELAY_MS);
    });
    return () => {
      live = false;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [accountId]);

  return loaded && loaded.accountId === accountId ? loaded.records : undefined;
};
