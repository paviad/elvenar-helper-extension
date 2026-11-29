import React from 'react';
import DownloadIcon from '@mui/icons-material/Download';
import ViewColumnIcon from '@mui/icons-material/ViewColumn';
import { Alert, Box, Button, Typography } from '@mui/material';
import { getBuildings } from '../elvenar/getBuildings';
import { getGoodsNames } from '../elvenar/getGoodsNames';
import { useTabStore } from '../util/tabStore';
import {
  activeFilters,
  BATTLE_COLUMNS,
  ColumnFilter,
  DEFAULT_VISIBLE,
  filterRecords,
  Filters,
  LabelContext,
  NO_LABELS,
  toCsv,
} from './battleColumns';
import { ActiveFilterChips, ColumnChooser, FilterPopover } from './BattleLogFilters';
import { BattleLogSummary } from './BattleLogSummary';
import { BattleLogTable } from './BattleLogTable';
import { summarise } from './battleSummary';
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

const Heading = () => (
  <Typography variant='h4' sx={{ fontWeight: 'bold' }}>
    Battle Log
  </Typography>
);

export const BattleLogMain = () => {
  const accountId = useTabStore((state) => state.accountId);
  const records = useBattleLog(accountId);

  const [labels, setLabels] = React.useState<LabelContext>(NO_LABELS);
  React.useEffect(() => {
    void Promise.all([getGoodsNames(), getBuildings()]).then(([goodsNames, buildings]) =>
      setLabels({ goodsNames, buildingNames: Object.fromEntries(buildings.map((b) => [b.id, b.name])) }),
    );
  }, []);

  const [filters, setFilters] = React.useState<Filters>({});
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
        <Heading />
      </Box>
    );
  }

  if (!records.length) {
    return (
      <Box sx={{ p: 3, mx: '10%' }}>
        <Box sx={{ mb: 2 }}>
          <Heading />
        </Box>
        <Alert severity='info'>
          No battles recorded for this city yet. Every fight you fight in the game from now on is recorded here: in
          tournaments, on the world map and in the spire. Fights from before cannot be recovered.
        </Alert>
      </Box>
    );
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const anyFilter = activeFilters(filters).length > 0;

  return (
    <Box sx={{ p: 3, mx: '2%' }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 2, mb: 2 }}>
        <Heading />
        <Typography variant='body2' sx={{ color: 'text.secondary' }}>
          {anyFilter ? `${filtered.length} of ${records.length} battles` : `${records.length} battles`}
        </Typography>
      </Box>

      <BattleLogSummary summary={summary} filters={filters} onFilters={setFilters} />

      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
        <Button
          size='small'
          variant='outlined'
          startIcon={<ViewColumnIcon />}
          onClick={(e) => setChooserAnchor(e.currentTarget)}
        >
          Columns and filters
        </Button>
        {anyFilter ? (
          <>
            <ActiveFilterChips filters={filters} onOpen={openFilter} onRemove={(key) => setFilter(key, undefined)} />
            <Button size='small' onClick={() => setFilters({})}>
              Clear filters
            </Button>
          </>
        ) : (
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>
            Filter with the icon by a column&apos;s name, or click a row of the summary. Click a battle for its details.
          </Typography>
        )}
        <Box sx={{ flexGrow: 1 }} />
        <Button
          size='small'
          startIcon={<DownloadIcon />}
          onClick={() => download(`battle-log-${stamp}.csv`, 'text/csv', toCsv(filtered, labels))}
        >
          CSV
        </Button>
        <Button
          size='small'
          startIcon={<DownloadIcon />}
          onClick={() =>
            download(`battle-log-${stamp}.json`, 'application/json', JSON.stringify(filtered, undefined, 2))
          }
        >
          JSON
        </Button>
      </Box>

      <BattleLogTable
        records={filtered}
        columns={columns}
        labels={labels}
        filters={filters}
        onOpenFilter={openFilter}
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
