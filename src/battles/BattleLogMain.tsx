import React from 'react';
import DownloadIcon from '@mui/icons-material/Download';
import ViewColumnIcon from '@mui/icons-material/ViewColumn';
import { Alert, Box, Button, Paper, Typography } from '@mui/material';
import { getBuildings } from '../elvenar/getBuildings';
import { getGoodsNames } from '../elvenar/getGoodsNames';
import { useTabStore } from '../util/tabStore';
import {
  activeFilters,
  BATTLE_COLUMNS,
  BattleSort,
  ColumnFilter,
  DEFAULT_SORT,
  DEFAULT_VISIBLE,
  filterRecords,
  Filters,
  LabelContext,
  NO_LABELS,
  toCsv,
} from './battleColumns';
import { battlesText } from './battleFormat';
import { ActiveFilterChips, ColumnChooser, FilterPopover } from './BattleLogFilters';
import { BattleLogSaved } from './BattleLogSaved';
import { BattleLogSummary } from './BattleLogSummary';
import { BattleLogTable } from './BattleLogTable';
import { BattleLogView, RECENT_MONTHS } from './battleLogView';
import { CrossedSwords } from './BattleLogVisuals';
import { summarise } from './battleSummary';
import { BANNER_GRADIENT, HAIRLINE } from './battleTheme';
import { useBattleLog } from './useBattleLog';

/** The viewer's own choice of columns, kept in this browser only. */
const COLUMNS_KEY = 'elvenassist.battleLog.columns';

const readVisible = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(COLUMNS_KEY) ?? 'null') as string[] | null;
    const known = stored?.filter((key) => BATTLE_COLUMNS.some((c) => c.key === key));
    return known?.length ? known : DEFAULT_VISIBLE;
  } catch {
    return DEFAULT_VISIBLE;
  }
};

const saveVisible = (keys: string[]) => {
  try {
    localStorage.setItem(COLUMNS_KEY, JSON.stringify(keys));
  } catch {
    // The choice is a convenience; without storage it lasts until the page closes.
  }
};

const download = (fileName: string, type: string, text: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** The banner across the top of the page, with the export buttons when there is something to export. */
const Banner = ({ count, children }: { count?: string; children?: React.ReactNode }) => (
  <Paper
    elevation={0}
    sx={{
      position: 'relative',
      overflow: 'hidden',
      mb: 2,
      px: { xs: 2, sm: 3 },
      py: 2.5,
      borderRadius: 3,
      color: '#fff',
      background: BANNER_GRADIENT,
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 2,
    }}
  >
    {/* A faint oversized emblem behind the text, so the banner is not a flat block of colour. */}
    <Box sx={{ position: 'absolute', right: -24, top: -36, opacity: 0.07, pointerEvents: 'none' }} aria-hidden='true'>
      <CrossedSwords size={180} />
    </Box>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexGrow: 1, minWidth: 0 }}>
      <CrossedSwords size={40} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant='h4' component='h1' sx={{ fontWeight: 700, lineHeight: 1.15 }}>
          Battle Log
        </Typography>
        <Typography variant='body2' sx={{ color: 'rgba(255,255,255,0.75)' }}>
          Every fight you fight, with the troops, the place and the boosts
          {count && (
            <Box component='span' sx={{ color: '#fff', fontWeight: 600 }}>
              {' · '}
              {count}
            </Box>
          )}
        </Typography>
      </Box>
    </Box>
    {children && <Box sx={{ display: 'flex', gap: 1, position: 'relative' }}>{children}</Box>}
  </Paper>
);

const bannerButtonSx = {
  color: '#fff',
  borderColor: 'rgba(255,255,255,0.45)',
  textTransform: 'none',
  '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.10)' },
} as const;

const monthName = (month: string) =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });

/** Which months are read, and the way to read the rest or go back to the latest ones. */
const MonthsShown = ({ view, onAll, onRecent }: { view: BattleLogView; onAll: () => void; onRecent: () => void }) => {
  const older = view.months.length - view.shown.length;
  return (
    <>
      <Typography variant='body2' sx={{ color: 'text.secondary' }}>
        {older > 0
          ? `Since ${monthName(view.shown[0])}, ${view.shown.length} of ${view.months.length} months`
          : `All ${view.months.length} months`}
      </Typography>
      <Button size='small' onClick={older > 0 ? onAll : onRecent} sx={{ textTransform: 'none' }}>
        {older > 0 ? 'Show all months' : 'Recent months only'}
      </Button>
    </>
  );
};

export const BattleLogMain = () => {
  const accountId = useTabStore((state) => state.accountId);
  // Which city all months were asked for, so another city starts again from its latest months.
  const [allMonthsFor, setAllMonthsFor] = React.useState<string>();
  const allMonths = !!accountId && allMonthsFor === accountId;
  const view = useBattleLog(accountId, allMonths);
  const records = view?.records;

  const [labels, setLabels] = React.useState<LabelContext>(NO_LABELS);
  React.useEffect(() => {
    void Promise.all([getGoodsNames(), getBuildings()]).then(([goodsNames, buildings]) =>
      setLabels({ goodsNames, buildingNames: Object.fromEntries(buildings.map((b) => [b.id, b.name])) }),
    );
  }, []);

  const [filters, setFilters] = React.useState<Filters>({});
  const [sort, setSort] = React.useState<BattleSort>(DEFAULT_SORT);
  const [visible, setVisible] = React.useState<string[]>(readVisible);
  const [chooserAnchor, setChooserAnchor] = React.useState<HTMLElement>();
  const [filterAnchor, setFilterAnchor] = React.useState<{ element: HTMLElement; key: string }>();

  const all = React.useMemo(() => records ?? [], [records]);
  const filtered = React.useMemo(() => filterRecords(all, filters, labels), [all, filters, labels]);
  const summary = React.useMemo(() => summarise(filtered, labels), [filtered, labels]);
  // Kept in the order of the column list, whatever order they were ticked in.
  const columns = React.useMemo(() => BATTLE_COLUMNS.filter((c) => visible.includes(c.key)), [visible]);

  const changeVisible = (keys: string[]) => {
    setVisible(keys);
    saveVisible(keys);
  };
  const setFilter = (key: string, filter: ColumnFilter | undefined) => {
    const next = { ...filters };
    if (filter) next[key] = filter;
    else delete next[key];
    setFilters(next);
  };
  const openFilter = (element: HTMLElement, key: string) => setFilterAnchor({ element, key });

  if (!accountId || !records) {
    return (
      <Box sx={{ p: 3, mx: '5%' }}>
        <Banner />
      </Box>
    );
  }

  if (!records.length) {
    return (
      <Box sx={{ p: 3, mx: '10%' }}>
        <Banner count={battlesText(0)} />
        <Alert severity='info'>
          No battles recorded for this city yet. Every fight you fight in the game from now on is recorded here: in
          tournaments, on the world map and in the spire. Fights from before cannot be recovered.
        </Alert>
      </Box>
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const anyFilter = activeFilters(filters).length > 0;

  const toolbar = (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 1,
        px: 1.5,
        py: 1,
        borderBottom: `1px solid ${HAIRLINE}`,
      }}
    >
      <Button
        size='small'
        variant='outlined'
        startIcon={<ViewColumnIcon />}
        onClick={(e) => setChooserAnchor(e.currentTarget)}
        sx={{ textTransform: 'none', borderColor: HAIRLINE, color: 'text.primary' }}
      >
        Columns and filters
      </Button>
      <BattleLogSaved
        current={{ filters, columns: visible, sort }}
        onApply={(view) => {
          setFilters(view.filters);
          changeVisible(view.columns);
          setSort(view.sort);
        }}
      />
      {anyFilter ? (
        <ActiveFilterChips filters={filters} onOpen={openFilter} onRemove={(key) => setFilter(key, undefined)} />
      ) : (
        <Typography variant='body2' sx={{ color: 'text.secondary' }}>
          Filter with the icon by a column&apos;s name, or click a row of the summary. Click a battle for its details.
        </Typography>
      )}
      <Box sx={{ flexGrow: 1 }} />
      {view && view.months.length > RECENT_MONTHS && (
        <MonthsShown view={view} onAll={() => setAllMonthsFor(accountId)} onRecent={() => setAllMonthsFor(undefined)} />
      )}
      <Typography variant='body2' sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
        {anyFilter
          ? `${filtered.length.toLocaleString()} of ${battlesText(records.length)}`
          : battlesText(records.length)}
      </Typography>
      {anyFilter && (
        <Button size='small' onClick={() => setFilters({})} sx={{ textTransform: 'none' }}>
          Clear filters
        </Button>
      )}
    </Box>
  );

  return (
    <Box sx={{ p: { xs: 2, sm: 3 }, mx: { xs: 0, md: '2%' } }}>
      <Banner count={battlesText(records.length)}>
        <Button
          size='small'
          variant='outlined'
          startIcon={<DownloadIcon />}
          sx={bannerButtonSx}
          title='The battles shown, one row each with every column'
          onClick={() => download(`battle-log-${stamp}.csv`, 'text/csv', toCsv(filtered, labels))}
        >
          CSV
        </Button>
        <Button
          size='small'
          variant='outlined'
          startIcon={<DownloadIcon />}
          sx={bannerButtonSx}
          title='The battles shown, with everything recorded'
          onClick={() =>
            download(`battle-log-${stamp}.json`, 'application/json', JSON.stringify(filtered, undefined, 2))
          }
        >
          JSON
        </Button>
      </Banner>

      <BattleLogSummary summary={summary} filters={filters} onFilters={setFilters} />

      <BattleLogTable
        records={filtered}
        columns={columns}
        labels={labels}
        filters={filters}
        onOpenFilter={openFilter}
        sort={sort}
        onSort={setSort}
        toolbar={toolbar}
      />

      <ColumnChooser
        anchor={chooserAnchor}
        visible={visible}
        filters={filters}
        onClose={() => setChooserAnchor(undefined)}
        onToggle={(key) => changeVisible(visible.includes(key) ? visible.filter((k) => k !== key) : [...visible, key])}
        onReset={() => changeVisible(DEFAULT_VISIBLE)}
        onOpenFilter={openFilter}
      />
      <FilterPopover
        anchor={filterAnchor}
        filters={filters}
        records={records}
        labels={labels}
        onClose={() => setFilterAnchor(undefined)}
        onChange={(filter) => filterAnchor && setFilter(filterAnchor.key, filter)}
      />
    </Box>
  );
};
