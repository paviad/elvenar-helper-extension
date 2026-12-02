import {
  BATTLE_COLUMNS,
  BattleSort,
  columnByKey,
  DEFAULT_SORT,
  DEFAULT_VISIBLE,
  Filters,
  isFilterActive,
} from './battleColumns';

/**
 * A way of looking at the log, kept under a name: the filters, the columns shown and the sort. Kept
 * in the browser rather than with a city, so one saved on one world works on every other.
 */
export interface SavedFilter {
  name: string;
  filters: Filters;
  columns: string[];
  sort: BattleSort;
}

export const SAVED_FILTERS_KEY = 'elvenassist.battleLog.savedFilters';

/** Where saved filters are kept: the page's localStorage, or a stand-in for it. */
export type FilterStorage = Pick<Storage, 'getItem' | 'setItem'>;

/**
 * A saved filter with what no longer fits taken out: a column renamed or removed since it was
 * saved is dropped, and the sort falls back to the newest fights first.
 */
const sanitize = (saved: SavedFilter): SavedFilter => {
  const filters = Object.fromEntries(
    Object.entries(saved.filters ?? {}).filter(([key, filter]) => columnByKey(key) && isFilterActive(filter)),
  );
  const known = (saved.columns ?? []).filter((key) => BATTLE_COLUMNS.some((c) => c.key === key));
  const columns = known.length ? known : DEFAULT_VISIBLE;
  const sort = saved.sort && columnByKey(saved.sort.key) ? saved.sort : DEFAULT_SORT;
  return { name: saved.name, filters, columns, sort };
};

export const readSavedFilters = (storage: FilterStorage): SavedFilter[] => {
  try {
    const stored = JSON.parse(storage.getItem(SAVED_FILTERS_KEY) ?? '[]') as SavedFilter[];
    return Array.isArray(stored) ? stored.filter((s) => s && typeof s.name === 'string').map(sanitize) : [];
  } catch {
    return [];
  }
};

export const writeSavedFilters = (storage: FilterStorage, saved: SavedFilter[]) => {
  try {
    storage.setItem(SAVED_FILTERS_KEY, JSON.stringify(saved));
  } catch {
    // Saved filters are a convenience; without storage they last until the page closes.
  }
};

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The list with this one saved: in place of one of the same name, or added at the end. */
export const withSaved = (list: SavedFilter[], saved: SavedFilter): SavedFilter[] => {
  const named = { ...saved, name: saved.name.trim() };
  const at = list.findIndex((s) => sameName(s.name, named.name));
  return at >= 0 ? list.map((s, i) => (i === at ? named : s)) : [...list, named];
};

/** The list with one renamed; a name another one has already is refused, and the list is returned as it was. */
export const withRenamed = (list: SavedFilter[], from: string, to: string): SavedFilter[] =>
  !to.trim() || list.some((s) => sameName(s.name, to) && !sameName(s.name, from))
    ? list
    : list.map((s) => (sameName(s.name, from) ? { ...s, name: to.trim() } : s));

export const withoutSaved = (list: SavedFilter[], name: string) => list.filter((s) => !sameName(s.name, name));

/** Whether the page is showing exactly what a saved filter shows, to mark it as the one in use. */
export const isShowing = (saved: SavedFilter, current: Omit<SavedFilter, 'name'>) => {
  const active = (filters: Filters) =>
    JSON.stringify(
      Object.entries(filters)
        .filter(([, f]) => isFilterActive(f))
        .sort(([a], [b]) => a.localeCompare(b)),
    );
  return (
    active(saved.filters) === active(current.filters) &&
    [...saved.columns].sort().join() === [...current.columns].sort().join() &&
    saved.sort.key === current.sort.key &&
    saved.sort.ascending === current.sort.ascending
  );
};
