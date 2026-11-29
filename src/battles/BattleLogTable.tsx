import React from 'react';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import {
  Box,
  Collapse,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
} from '@mui/material';
import {
  BattleColumn,
  Filters,
  formatCell,
  isFilterActive,
  isNumericColumn,
  LabelContext,
  sortRecords,
} from './battleColumns';
import { BattleLogDetails } from './BattleLogDetails';
import { FilterButton } from './BattleLogFilters';
import { BattleRecord } from './battleRecord';

const ROWS_PER_PAGE = 50;

interface BattleLogTableProps {
  /** The fights that pass the filters. */
  records: BattleRecord[];
  columns: BattleColumn[];
  labels: LabelContext;
  filters: Filters;
  onOpenFilter: (element: HTMLElement, key: string) => void;
}

const outcomeColour = (outcome: BattleRecord['outcome']) => (outcome === 'won' ? 'success.main' : 'error.main');

export const BattleLogTable = ({ records, columns, labels, filters, onOpenFilter }: BattleLogTableProps) => {
  const [sortKey, setSortKey] = React.useState('at');
  const [ascending, setAscending] = React.useState(false);
  const [page, setPage] = React.useState(0);
  const [open, setOpen] = React.useState<ReadonlySet<string>>(new Set());

  const sorted = React.useMemo(
    () => sortRecords(records, sortKey, ascending, labels),
    [records, sortKey, ascending, labels],
  );

  // A filter can leave fewer pages than the one being shown.
  const lastPage = Math.max(0, Math.ceil(sorted.length / ROWS_PER_PAGE) - 1);
  const shownPage = Math.min(page, lastPage);

  const sortBy = (key: string) => {
    // Dates and figures are mostly wanted biggest first, names from A.
    const column = columns.find((c) => c.key === key);
    setAscending(key === sortKey ? !ascending : !(column && isNumericColumn(column)));
    setSortKey(key);
    setPage(0);
  };

  const toggleOpen = (id: string) => {
    const next = new Set(open);
    if (!next.delete(id)) next.add(id);
    setOpen(next);
  };

  return (
    <Paper variant='outlined'>
      <TableContainer>
        <Table size='small' sx={{ '& td, & th': { px: 1 } }}>
          <TableHead>
            <TableRow>
              <TableCell padding='checkbox' />
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  align={isNumericColumn(column) && column.type !== 'date' ? 'right' : 'left'}
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  <TableSortLabel
                    active={sortKey === column.key}
                    direction={sortKey === column.key && !ascending ? 'desc' : 'asc'}
                    onClick={() => sortBy(column.key)}
                  >
                    {column.label}
                  </TableSortLabel>
                  <FilterButton
                    active={isFilterActive(filters[column.key])}
                    onOpen={(element) => onOpenFilter(element, column.key)}
                  />
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {sorted.slice(shownPage * ROWS_PER_PAGE, (shownPage + 1) * ROWS_PER_PAGE).map((record) => {
              const expanded = open.has(record.id);
              return (
                <React.Fragment key={record.id}>
                  <TableRow
                    hover
                    onClick={() => toggleOpen(record.id)}
                    sx={{ cursor: 'pointer', '& > td': { borderBottom: expanded ? 'unset' : undefined } }}
                  >
                    <TableCell padding='checkbox'>
                      <IconButton size='small' title={expanded ? 'Hide the details' : 'Show the details'}>
                        {expanded ? (
                          <KeyboardArrowDownIcon fontSize='small' />
                        ) : (
                          <KeyboardArrowRightIcon fontSize='small' />
                        )}
                      </IconButton>
                    </TableCell>
                    {columns.map((column) => (
                      <TableCell
                        key={column.key}
                        align={isNumericColumn(column) && column.type !== 'date' ? 'right' : 'left'}
                        sx={{
                          whiteSpace: column.type === 'multi' ? 'normal' : 'nowrap',
                          maxWidth: column.type === 'multi' ? 280 : undefined,
                          color: column.key === 'outcome' ? outcomeColour(record.outcome) : undefined,
                        }}
                      >
                        {formatCell(column, record, labels)}
                      </TableCell>
                    ))}
                  </TableRow>
                  {expanded && (
                    <TableRow>
                      <TableCell colSpan={columns.length + 1} sx={{ bgcolor: 'action.hover' }}>
                        <Collapse in appear>
                          <Box sx={{ overflowX: 'auto' }}>
                            <BattleLogDetails record={record} labels={labels} />
                          </Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })}
            {sorted.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length + 1} align='center' sx={{ color: 'text.secondary', py: 3 }}>
                  No battles match the filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component='div'
        count={sorted.length}
        page={shownPage}
        onPageChange={(_, next) => setPage(next)}
        rowsPerPage={ROWS_PER_PAGE}
        rowsPerPageOptions={[ROWS_PER_PAGE]}
      />
    </Paper>
  );
};
