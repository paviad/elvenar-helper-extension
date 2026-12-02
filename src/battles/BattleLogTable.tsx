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
  BattleSort,
  Filters,
  isFilterActive,
  isNumericColumn,
  LabelContext,
  sortRecords,
} from './battleColumns';
import { renderCell } from './BattleLogCells';
import { BattleLogDetails } from './BattleLogDetails';
import { FilterButton } from './BattleLogFilters';
import { tabularNums } from './BattleLogVisuals';
import { BattleRecord } from './battleRecord';
import { ACCENT_WIDTH, GRIDLINE, HAIRLINE, HEADER_TINT, outcomeColour } from './battleTheme';

const ROWS_PER_PAGE = 50;

interface BattleLogTableProps {
  /** The fights that pass the filters. */
  records: BattleRecord[];
  columns: BattleColumn[];
  labels: LabelContext;
  filters: Filters;
  onOpenFilter: (element: HTMLElement, key: string) => void;
  /** Which column the fights are sorted by, kept by the page so a saved filter can bring it back. */
  sort: BattleSort;
  onSort: (sort: BattleSort) => void;
  /** The row of controls above the table. */
  toolbar?: React.ReactNode;
}

const alignOf = (column: BattleColumn) => (isNumericColumn(column) && column.type !== 'date' ? 'right' : 'left');

export const BattleLogTable = ({
  records,
  columns,
  labels,
  filters,
  onOpenFilter,
  sort,
  onSort,
  toolbar,
}: BattleLogTableProps) => {
  const { key: sortKey, ascending } = sort;
  const [page, setPage] = React.useState(0);
  const [open, setOpen] = React.useState<ReadonlySet<string>>(new Set());

  // The table is usually wider than the page and scrolls sideways; a fight's details are kept to
  // the part in view, so both armies show side by side without scrolling.
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [visibleWidth, setVisibleWidth] = React.useState<number>();
  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => setVisibleWidth(container.clientWidth));
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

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
    onSort({ key, ascending: key === sortKey ? !ascending : !(column && isNumericColumn(column)) });
    setPage(0);
  };

  const toggleOpen = (id: string) => {
    const next = new Set(open);
    if (!next.delete(id)) next.add(id);
    setOpen(next);
  };

  return (
    <Paper variant='outlined' sx={{ borderColor: HAIRLINE, borderRadius: 3, overflow: 'hidden' }}>
      {toolbar}
      {/* A bounded height keeps the header in view while the rows scroll under it. */}
      <TableContainer ref={containerRef} sx={{ maxHeight: '75vh' }}>
        <Table
          size='small'
          stickyHeader
          sx={{
            '& td, & th': { px: 1, borderColor: GRIDLINE },
            '& td': { ...tabularNums },
            '& th': {
              bgcolor: HEADER_TINT,
              fontWeight: 600,
              fontSize: 12,
              color: 'text.secondary',
              borderBottomColor: HAIRLINE,
            },
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell padding='checkbox' />
              {columns.map((column) => (
                <TableCell key={column.key} align={alignOf(column)} sx={{ whiteSpace: 'nowrap' }}>
                  <TableSortLabel
                    active={sortKey === column.key}
                    direction={sortKey === column.key && !ascending ? 'desc' : 'asc'}
                    onClick={() => sortBy(column.key)}
                  >
                    <Box component='span' sx={{ whiteSpace: 'pre', textAlign: alignOf(column) }}>
                      {column.heading ?? column.label}
                    </Box>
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
                    <TableCell
                      padding='checkbox'
                      sx={{
                        boxShadow: `inset ${ACCENT_WIDTH}px 0 0 ${outcomeColour(record.outcome)}`,
                      }}
                    >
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
                        align={alignOf(column)}
                        sx={{
                          whiteSpace: column.type === 'multi' ? 'normal' : 'nowrap',
                          maxWidth: column.type === 'multi' ? 320 : undefined,
                        }}
                      >
                        {renderCell(column, record, labels)}
                      </TableCell>
                    ))}
                  </TableRow>
                  {expanded && (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length + 1}
                        sx={{
                          bgcolor: HEADER_TINT,
                          boxShadow: `inset ${ACCENT_WIDTH}px 0 0 ${outcomeColour(record.outcome)}`,
                        }}
                      >
                        <Collapse in appear>
                          <Box
                            sx={{
                              position: 'sticky',
                              left: 8,
                              width: visibleWidth ? visibleWidth - 16 : undefined,
                              overflowX: 'auto',
                            }}
                          >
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
        sx={{ borderTop: `1px solid ${HAIRLINE}` }}
      />
    </Paper>
  );
};
