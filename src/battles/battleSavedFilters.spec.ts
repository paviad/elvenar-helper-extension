import { DEFAULT_SORT, DEFAULT_VISIBLE } from './battleColumns';
import {
  FilterStorage,
  isShowing,
  readSavedFilters,
  SAVED_FILTERS_KEY,
  SavedFilter,
  withoutSaved,
  withRenamed,
  withSaved,
  writeSavedFilters,
} from './battleSavedFilters';

const memory = (initial?: string): FilterStorage & { items: Record<string, string> } => {
  const items: Record<string, string> = initial === undefined ? {} : { [SAVED_FILTERS_KEY]: initial };
  return { items, getItem: (key) => items[key] ?? null, setItem: (key, value) => void (items[key] = value) };
};

const spireLosses: SavedFilter = {
  name: 'Spire losses',
  filters: {
    event: { type: 'values', values: ['This spire'] },
    outcome: { type: 'values', values: ['Lost'] },
  },
  columns: ['at', 'event', 'outcome', 'lost'],
  sort: { key: 'lost', ascending: false },
};

describe('reading and writing', () => {
  it('reads back what it wrote', () => {
    const storage = memory();
    writeSavedFilters(storage, [spireLosses]);
    expect(readSavedFilters(storage)).toEqual([spireLosses]);
  });

  it('reads nothing from nothing, or from what is not a list', () => {
    expect(readSavedFilters(memory())).toEqual([]);
    expect(readSavedFilters(memory('not json'))).toEqual([]);
    expect(readSavedFilters(memory('{"name":"x"}'))).toEqual([]);
  });

  it('drops what no longer fits: unknown columns, empty filters and a sort by a gone column', () => {
    const storage = memory(
      JSON.stringify([
        {
          name: 'Old',
          filters: { week: { type: 'values', values: ['x'] }, mode: { type: 'values', values: [] } },
          columns: ['week'],
          sort: { key: 'week', ascending: true },
        },
      ]),
    );
    expect(readSavedFilters(storage)).toEqual([
      { name: 'Old', filters: {}, columns: DEFAULT_VISIBLE, sort: DEFAULT_SORT },
    ]);
  });
});

describe('the list', () => {
  const other: SavedFilter = { ...spireLosses, name: 'Tournament', filters: {} };

  it('replaces one saved again under the same name, whatever its case', () => {
    const list = withSaved([spireLosses, other], { ...spireLosses, name: ' spire LOSSES ', filters: {} });
    expect(list.map((s) => s.name)).toEqual(['spire LOSSES', 'Tournament']);
    expect(list[0].filters).toEqual({});
  });

  it('adds a new one at the end', () => {
    expect(withSaved([spireLosses], other).map((s) => s.name)).toEqual(['Spire losses', 'Tournament']);
  });

  it('renames, but not onto a name already taken or to nothing', () => {
    const list = [spireLosses, other];
    expect(withRenamed(list, 'Spire losses', 'Spire, lost').map((s) => s.name)).toEqual(['Spire, lost', 'Tournament']);
    expect(withRenamed(list, 'Spire losses', 'tournament')).toBe(list);
    expect(withRenamed(list, 'Spire losses', '  ')).toBe(list);
    expect(withRenamed(list, 'Spire losses', 'SPIRE LOSSES').map((s) => s.name)).toEqual([
      'SPIRE LOSSES',
      'Tournament',
    ]);
  });

  it('deletes by name', () => {
    expect(withoutSaved([spireLosses, other], 'spire losses')).toEqual([other]);
  });
});

describe('isShowing', () => {
  const current = { filters: spireLosses.filters, columns: spireLosses.columns, sort: spireLosses.sort };

  it('knows the saved filter the page is showing, whatever the order of filters and columns', () => {
    const reordered = {
      filters: {
        outcome: spireLosses.filters.outcome,
        event: spireLosses.filters.event,
        mode: { type: 'text' as const, text: '' },
      },
      columns: [...spireLosses.columns].reverse(),
      sort: spireLosses.sort,
    };
    expect(isShowing(spireLosses, current)).toBe(true);
    expect(isShowing(spireLosses, reordered)).toBe(true);
  });

  it('knows when anything differs', () => {
    expect(isShowing(spireLosses, { ...current, sort: { key: 'lost', ascending: true } })).toBe(false);
    expect(isShowing(spireLosses, { ...current, columns: ['at'] })).toBe(false);
    expect(isShowing(spireLosses, { ...current, filters: {} })).toBe(false);
  });
});
