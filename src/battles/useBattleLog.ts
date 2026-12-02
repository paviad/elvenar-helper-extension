import React from 'react';
import { listen } from '../chrome/messages';
import { BattleLogView, readBattleLogView } from './battleLogView';

/** A burst of fights (a spire battle's waves) is read once, after the last of them. */
const REREAD_DELAY_MS = 300;

/**
 * The account's battle log, kept current as fights come in: its latest months, or all of them.
 * Undefined while loading.
 */
export const useBattleLog = (accountId: string | undefined, all: boolean) => {
  // Kept with the account it was read for, so another city's log is never shown while this one loads.
  // The same city's earlier read stays up while more of its months come in.
  const [loaded, setLoaded] = React.useState<{ accountId: string; view: BattleLogView }>();

  React.useEffect(() => {
    if (!accountId) {
      return;
    }
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reread = () =>
      void readBattleLogView(accountId, all).then(
        (view) => live && setLoaded({ accountId, view }),
        (error: unknown) => {
          console.warn('ElvenAssist: could not read the battle log', error);
          if (live) setLoaded({ accountId, view: { records: [], months: [], shown: [] } });
        },
      );
    reread();
    const unsubscribe = listen('battleLogUpdated', (message) => {
      if (message.accountId !== accountId) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(reread, REREAD_DELAY_MS);
    });
    return () => {
      live = false;
      clearTimeout(timer);
      unsubscribe();
    };
  }, [accountId, all]);

  return loaded && loaded.accountId === accountId ? loaded.view : undefined;
};
