import React from 'react';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import FilterAltOutlinedIcon from '@mui/icons-material/FilterAltOutlined';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  IconButton,
  List,
  ListItem,
  Popover,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import {
  activeFilters,
  BATTLE_COLUMNS,
  BattleColumn,
  columnByKey,
  ColumnFilter,
  Filters,
  isFilterActive,
  LabelContext,
  valuesPresent,
} from './battleColumns';
import { BattleRecord } from './battleRecord';
import { dayOf } from './battleSummary';

/** A local `YYYY-MM-DD`, as a date input takes it, to the start of that day in epoch ms. */
const dayStart = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
};
const dayEnd = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d + 1).getTime() - 1;
};
const parseNumber = (text: string) => (text.trim() === '' || isNaN(Number(text)) ? undefined : Number(text));

interface FilterEditorProps {
  column: BattleColumn;
  filter: ColumnFilter | undefined;
  records: BattleRecord[];
  labels: LabelContext;
  onChange: (filter: ColumnFilter | undefined) => void;
}

/** The one editor a column's type calls for. */
export const FilterEditor = ({ column, filter, records, labels, onChange }: FilterEditorProps) => {
  if (column.type === 'text') {
    return (
      <TextField
        size='small'
        autoFocus
        fullWidth
        label='Contains'
        value={filter?.type === 'text' ? filter.text : ''}
        onChange={(e) => onChange({ type: 'text', text: e.target.value })}
      />
    );
  }

  if (column.type === 'number' || column.type === 'date') {
    const range = filter?.type === 'range' ? filter : { min: undefined, max: undefined };
    const isDate = column.type === 'date';
    const shown = (n: number | undefined) => (n === undefined ? '' : isDate ? dayOf(n) : String(n));
    const set = (bound: 'min' | 'max', text: string) => {
      const n = isDate ? (text ? (bound === 'min' ? dayStart(text) : dayEnd(text)) : undefined) : parseNumber(text);
      onChange({ type: 'range', ...range, [bound]: n });
    };
    return (
      <Box sx={{ display: 'flex', gap: 1 }}>
        {(['min', 'max'] as const).map((bound) => (
          <TextField
            key={bound}
            size='small'
            type={isDate ? 'date' : 'number'}
            label={isDate ? (bound === 'min' ? 'From' : 'To') : bound === 'min' ? 'At least' : 'At most'}
            defaultValue={shown(range[bound])}
            onChange={(e) => set(bound, e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: isDate ? 175 : 125 }}
          />
        ))}
      </Box>
    );
  }

  const picked = filter?.type === 'values' ? filter : { type: 'values' as const, values: [] as string[] };
  const present = valuesPresent(records, column, labels);
  // A value picked earlier stays listed, so it can be unpicked, even when no fight has it now.
  for (const value of picked.values) {
    if (!present.some((p) => p.value === value)) present.push({ value, count: 0 });
  }
  const toggle = (value: string) =>
    onChange({
      ...picked,
      values: picked.values.includes(value) ? picked.values.filter((v) => v !== value) : [...picked.values, value],
    });
  return (
    <Box>
      {column.type === 'multi' && (
        <FormControlLabel
          control={
            <Switch
              size='small'
              checked={!!picked.all}
              onChange={(e) => onChange({ ...picked, all: e.target.checked })}
            />
          }
          label={<Typography variant='body2'>Fights with all of the picked values, not any</Typography>}
        />
      )}
      {present.length === 0 && (
        <Typography variant='body2' sx={{ color: 'text.secondary' }}>
          No fight has a value here.
        </Typography>
      )}
      <List dense disablePadding sx={{ maxHeight: 320, overflow: 'auto' }}>
        {present.map(({ value, count }) => (
          <ListItem key={value} disablePadding>
            <FormControlLabel
              control={<Checkbox size='small' checked={picked.values.includes(value)} onChange={() => toggle(value)} />}
              label={
                <Typography variant='body2'>
                  {value}{' '}
                  <Box component='span' sx={{ color: 'text.secondary' }}>
                    {column.describe?.(value, labels) && `${column.describe(value, labels)} `}({count})
                  </Box>
                </Typography>
              }
            />
          </ListItem>
        ))}
      </List>
    </Box>
  );
};

interface FilterPopoverProps extends Omit<FilterEditorProps, 'column' | 'filter'> {
  anchor: { element: HTMLElement; key: string } | undefined;
  filters: Filters;
  onClose: () => void;
}

export const FilterPopover = ({ anchor, filters, onClose, onChange, ...rest }: FilterPopoverProps) => {
  const column = anchor && columnByKey(anchor.key);
  const [clears, setClears] = React.useState(0);
  return (
    <Popover
      open={!!column}
      anchorEl={anchor?.element}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
    >
      {column && (
        <Box sx={{ p: 2, minWidth: 275, maxWidth: 425 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
            <Typography variant='subtitle2' sx={{ flexGrow: 1 }}>
              {column.label}
            </Typography>
            <Button
              size='small'
              disabled={!isFilterActive(filters[column.key])}
              onClick={() => {
                onChange(undefined);
                setClears(clears + 1);
              }}
            >
              Clear
            </Button>
          </Box>
          {/* Keyed so the number and date fields start again from what the filter holds. */}
          <FilterEditor
            key={`${column.key}:${clears}`}
            column={column}
            filter={filters[column.key]}
            onChange={onChange}
            {...rest}
          />
        </Box>
      )}
    </Popover>
  );
};

/** The icon a column's filter opens from, filled while the column filters something. */
export const FilterButton = ({ active, onOpen }: { active: boolean; onOpen: (element: HTMLElement) => void }) => (
  <IconButton
    size='small'
    title={active ? 'Change this filter' : 'Filter by this'}
    onClick={(e) => {
      e.stopPropagation();
      onOpen(e.currentTarget);
    }}
    sx={{ p: 0.25, ml: 0.25 }}
  >
    {active ? (
      <FilterAltIcon fontSize='inherit' color='primary' />
    ) : (
      <FilterAltOutlinedIcon fontSize='inherit' sx={{ opacity: 0.5 }} />
    )}
  </IconButton>
);

const describeFilter = (column: BattleColumn, filter: ColumnFilter) => {
  switch (filter.type) {
    case 'text':
      return `contains "${filter.text.trim()}"`;
    case 'values':
      return filter.values.join(filter.all ? ' and ' : ', ');
    case 'range': {
      const show = (n: number) => (column.type === 'date' ? dayOf(n) : n.toLocaleString());
      if (filter.min !== undefined && filter.max !== undefined) {
        return filter.min === filter.max ? show(filter.min) : `${show(filter.min)} to ${show(filter.max)}`;
      }
      return filter.min !== undefined ? `from ${show(filter.min)}` : `up to ${show(filter.max!)}`;
    }
  }
};

/** The filters in force, one chip each: a click changes it, the cross removes it. */
export const ActiveFilterChips = ({
  filters,
  onOpen,
  onRemove,
}: {
  filters: Filters;
  onOpen: (element: HTMLElement, key: string) => void;
  onRemove: (key: string) => void;
}) => (
  <>
    {activeFilters(filters).map(([key, filter]) => {
      const column = columnByKey(key)!;
      return (
        <Chip
          key={key}
          size='small'
          label={`${column.label}: ${describeFilter(column, filter)}`}
          onClick={(e) => onOpen(e.currentTarget, key)}
          onDelete={() => onRemove(key)}
          sx={{ maxWidth: 360 }}
        />
      );
    })}
  </>
);

/** Every column, hidden or shown, with a box to show it and its filter. */
export const ColumnChooser = ({
  anchor,
  visible,
  filters,
  onClose,
  onToggle,
  onReset,
  onOpenFilter,
}: {
  anchor: HTMLElement | undefined;
  visible: string[];
  filters: Filters;
  onClose: () => void;
  onToggle: (key: string) => void;
  onReset: () => void;
  onOpenFilter: (element: HTMLElement, key: string) => void;
}) => (
  <Popover
    open={!!anchor}
    anchorEl={anchor}
    onClose={onClose}
    anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
  >
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
        <Typography variant='subtitle2' sx={{ flexGrow: 1 }}>
          Columns and filters
        </Typography>
        <Button size='small' onClick={onReset}>
          Default columns
        </Button>
      </Box>
      <Box sx={{ columnCount: 2, columnGap: 3 }}>
        {BATTLE_COLUMNS.map((column) => (
          <Box key={column.key} sx={{ display: 'flex', alignItems: 'center', breakInside: 'avoid' }}>
            <FormControlLabel
              sx={{ flexGrow: 1, mr: 0 }}
              control={
                <Checkbox size='small' checked={visible.includes(column.key)} onChange={() => onToggle(column.key)} />
              }
              label={<Typography variant='body2'>{column.label}</Typography>}
            />
            <FilterButton
              active={isFilterActive(filters[column.key])}
              onOpen={(element) => onOpenFilter(element, column.key)}
            />
          </Box>
        ))}
      </Box>
    </Box>
  </Popover>
);
