import React from 'react';
import BalanceIcon from '@mui/icons-material/Balance';
import CancelIcon from '@mui/icons-material/Cancel';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DiamondIcon from '@mui/icons-material/Diamond';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import GroupsIcon from '@mui/icons-material/Groups';
import HealingIcon from '@mui/icons-material/Healing';
import HeartBrokenIcon from '@mui/icons-material/HeartBroken';
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech';
import ShieldIcon from '@mui/icons-material/Shield';
import SportsKabaddiIcon from '@mui/icons-material/SportsKabaddi';
import {
  Box,
  Chip,
  Paper,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import { Filters, TOURNAMENT_POINTS_NOTE } from './battleColumns';
import { battlesText, compactNumber, exchangeRatio, formatExchangeRatio, percentText } from './battleFormat';
import { FigureWithBar, MeterBar, RingMeter, tabularNums } from './BattleLogVisuals';
import { TOURNAMENT_POINTS } from './battleRecord';
import { BattleSummary, lossPercentOf, sharePercent, SummaryGroup, Tally, winPercent } from './battleSummary';
import {
  ACCENT_WIDTH,
  ACTIVE_ACCENT,
  ACTIVE_TINT,
  GRIDLINE,
  HAIRLINE,
  HEADER_TINT,
  STATUS,
  SUMMARY_BAR_HEIGHT,
} from './battleTheme';

type IconType = typeof ShieldIcon;

const enemyLossPercentOf = (t: Tally) =>
  t.enemyUnits ? Math.round((t.enemyLost / t.enemyUnits) * 1000) / 10 : undefined;

/** A figure that may be compacted, with the full figure a hover away when it was. */
const BigFigure = ({ value }: { value: number }) => {
  const compact = compactNumber(value);
  const full = value.toLocaleString();
  const text = (
    <Typography component='span' sx={{ fontSize: 26, fontWeight: 600, lineHeight: 1.15, ...tabularNums }}>
      {compact}
    </Typography>
  );
  return compact === full ? text : <Tooltip title={full}>{text}</Tooltip>;
};

const StatTile = ({
  label,
  icon: Icon,
  children,
  footer,
}: {
  label: string;
  icon: IconType;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) => (
  <Paper
    variant='outlined'
    sx={{ p: 1.5, borderColor: HAIRLINE, borderRadius: 3, display: 'flex', flexDirection: 'column', gap: 0.5 }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Icon sx={{ fontSize: 16, color: 'text.disabled' }} />
      <Typography variant='caption' sx={{ color: 'text.secondary', fontWeight: 500 }}>
        {label}
      </Typography>
    </Box>
    {children}
    {footer && (
      <Typography variant='caption' component='div' sx={{ color: 'text.secondary', ...tabularNums }}>
        {footer}
      </Typography>
    )}
  </Paper>
);

const Count = ({
  icon: Icon,
  colour,
  value,
  label,
}: {
  icon: IconType;
  colour: string;
  value: number;
  label: string;
}) => (
  <Box component='span' title={label} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25 }}>
    <Icon sx={{ fontSize: 13, color: colour }} />
    {value.toLocaleString()} {label.toLowerCase()}
  </Box>
);

/** Your loss rate and the enemy's, one bar each, so the gap between them shows at a glance. */
const LossComparison = ({ total }: { total: Tally }) => {
  const rows = [
    { label: 'You', value: lossPercentOf(total), colour: STATUS.critical },
    { label: 'Enemy', value: enemyLossPercentOf(total), colour: STATUS.good },
  ];
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', columnGap: 0.75, rowGap: 0.25, mt: 0.5 }}>
      {rows.map((row) => (
        <React.Fragment key={row.label}>
          <Typography variant='caption' sx={{ color: 'text.secondary' }}>
            {row.label}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <MeterBar percent={row.value} colour={row.colour} height={SUMMARY_BAR_HEIGHT} width='100%' />
          </Box>
          <Typography variant='caption' sx={{ color: 'text.primary', textAlign: 'right', ...tabularNums }}>
            {percentText(row.value) || '—'} lost
          </Typography>
        </React.Fragment>
      ))}
    </Box>
  );
};

const StatTiles = ({ total }: { total: Tally }) => {
  const ratio = exchangeRatio(total.enemyLost, total.unitsLost);
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 1.5 }}>
      <StatTile label='Battles' icon={SportsKabaddiIcon}>
        <BigFigure value={total.fights} />
      </StatTile>
      <StatTile label='Win rate' icon={MilitaryTechIcon}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <RingMeter percent={winPercent(total)} size={60} />
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: 12,
              color: 'text.secondary',
              ...tabularNums,
            }}
          >
            <Count icon={CheckCircleIcon} colour={STATUS.good} value={total.won} label='Won' />
            <Count icon={CancelIcon} colour={STATUS.critical} value={total.lost} label='Lost' />
          </Box>
        </Box>
      </StatTile>
      <StatTile label='Units sent' icon={GroupsIcon} footer={`${compactNumber(total.enemyUnits)} enemy units faced`}>
        <BigFigure value={total.sent} />
      </StatTile>
      <StatTile label='Your dead' icon={HeartBrokenIcon} footer='Before healing'>
        <BigFigure value={total.killed} />
      </StatTile>
      <StatTile label='Healed' icon={HealingIcon}>
        <BigFigure value={total.healed} />
      </StatTile>
      <StatTile label='Your losses' icon={ShieldIcon} footer={`${percentText(lossPercentOf(total)) || '—'} of sent`}>
        <BigFigure value={total.unitsLost} />
      </StatTile>
      <StatTile
        label='Enemy losses'
        icon={GpsFixedIcon}
        footer={`${percentText(enemyLossPercentOf(total)) || '—'} of their units`}
      >
        <BigFigure value={total.enemyLost} />
      </StatTile>
      <StatTile label='Exchange ratio' icon={BalanceIcon}>
        <Tooltip title='Enemy units lost for each unit of yours lost'>
          <Typography component='span' sx={{ fontSize: 26, fontWeight: 600, lineHeight: 1.15, ...tabularNums }}>
            {formatExchangeRatio(ratio)}
          </Typography>
        </Tooltip>
        {ratio === Infinity && (
          <Typography variant='caption' sx={{ color: 'text.secondary' }}>
            No losses
          </Typography>
        )}
        <LossComparison total={total} />
      </StatTile>
      <StatTile label='Revive cost' icon={DiamondIcon} footer='Diamonds'>
        <BigFigure value={total.reviveCost} />
      </StatTile>
    </Box>
  );
};

/** Whether the table already shows exactly this group's filters. */
const isApplied = (filters: Filters, group: SummaryGroup) =>
  !!group.filters &&
  Object.entries(group.filters).every(([key, filter]) => JSON.stringify(filters[key]) === JSON.stringify(filter));

type ColumnSet = 'fights' | 'troops' | 'enemyTroops';

const TABS: { key: keyof BattleSummary; label: string; groupLabel: string; columns: ColumnSet; note?: string }[] = [
  { key: 'byKind', label: 'Kind', groupLabel: 'Kind', columns: 'fights' },
  { key: 'byRound', label: 'Tournament rounds', groupLabel: 'Round', columns: 'fights' },
  { key: 'bySpireWave', label: 'Spire', groupLabel: 'Floor and wave', columns: 'fights' },
  {
    key: 'byTroopType',
    label: 'Your troops',
    groupLabel: 'Troop',
    columns: 'troops',
    note: 'Squads counts every squad of the troop you sent, and the share is of all the squads you sent in the battles shown. Units sent and lost count only that troop; fights and wins count every fight it was in.',
  },
  {
    key: 'byEnemyType',
    label: 'Enemy troops',
    groupLabel: 'Enemy',
    columns: 'enemyTroops',
    note: 'Squads counts every squad of the unit you faced, and the share is of all the enemy squads in the battles shown. Units and lost count only that unit; fights and wins count every fight it was in.',
  },
  {
    key: 'byEnemyClass',
    label: 'Enemy classes',
    groupLabel: 'Enemy class',
    columns: 'fights',
    note: 'Every fight against at least one squad of the class, with your whole army counted.',
  },
  { key: 'byDay', label: 'Days', groupLabel: 'Day', columns: 'fights' },
];

const bar = (key: string, value: number | undefined, colour: string) => (
  <FigureWithBar key={key} text={percentText(value)} percent={value} colour={colour} height={SUMMARY_BAR_HEIGHT} />
);

/** The columns of each kind of breakdown, after the group's name: their headings, and the cells for a group. */
const COLUMN_SETS: Record<ColumnSet, { headings: string[]; cells: (t: Tally, total: Tally) => React.ReactNode[] }> = {
  fights: {
    headings: [
      'Fights',
      'Won',
      'Win %',
      'Sent',
      'Healed',
      'You lost',
      'Your loss %',
      'Enemy units',
      'Enemy lost',
      'Revive cost',
    ],
    cells: (t) => [
      t.fights.toLocaleString(),
      t.won.toLocaleString(),
      bar('win', winPercent(t), STATUS.good),
      t.sent.toLocaleString(),
      t.healed.toLocaleString(),
      t.unitsLost.toLocaleString(),
      bar('loss', lossPercentOf(t), STATUS.critical),
      t.enemyUnits.toLocaleString(),
      t.enemyLost.toLocaleString(),
      t.reviveCost.toLocaleString(),
    ],
  },
  troops: {
    headings: ['Squads', 'Share of squads', 'Fights', 'Won', 'Win %', 'Units sent', 'You lost', 'Your loss %'],
    cells: (t, total) => [
      t.squads.toLocaleString(),
      bar('share', sharePercent(t.squads, total.squads), ACTIVE_ACCENT),
      t.fights.toLocaleString(),
      t.won.toLocaleString(),
      bar('win', winPercent(t), STATUS.good),
      t.sent.toLocaleString(),
      t.unitsLost.toLocaleString(),
      bar('loss', lossPercentOf(t), STATUS.critical),
    ],
  },
  enemyTroops: {
    headings: ['Squads', 'Share of squads', 'Fights', 'Won', 'Win %', 'Units', 'Lost', 'Their loss %'],
    cells: (t, total) => [
      t.enemySquads.toLocaleString(),
      bar('share', sharePercent(t.enemySquads, total.enemySquads), ACTIVE_ACCENT),
      t.fights.toLocaleString(),
      t.won.toLocaleString(),
      bar('win', winPercent(t), STATUS.good),
      t.enemyUnits.toLocaleString(),
      t.enemyLost.toLocaleString(),
      bar('loss', enemyLossPercentOf(t), STATUS.good),
    ],
  },
};

const GroupTable = ({
  groups,
  groupLabel,
  columns,
  total,
  filters,
  onApply,
}: {
  groups: SummaryGroup[];
  groupLabel: string;
  columns: ColumnSet;
  total: Tally;
  filters: Filters;
  onApply: (group: SummaryGroup, applied: boolean) => void;
}) => {
  if (!groups.length) {
    return (
      <Typography variant='body2' sx={{ color: 'text.secondary', p: 2 }}>
        No fights of this kind among the battles shown.
      </Typography>
    );
  }
  const { headings, cells } = COLUMN_SETS[columns];
  return (
    <Box sx={{ maxHeight: 360, overflow: 'auto' }}>
      <Table
        size='small'
        stickyHeader
        sx={{
          '& td, & th': { py: 0.5, borderColor: GRIDLINE, whiteSpace: 'nowrap' },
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
            {[groupLabel, ...headings].map((h, i) => (
              <TableCell key={h} align={i ? 'right' : 'left'}>
                {h}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {groups.map((group) => {
            const applied = isApplied(filters, group);
            return (
              <TableRow
                key={group.key}
                hover
                selected={applied}
                onClick={() => onApply(group, applied)}
                title={applied ? 'Show all again' : 'Show only these battles'}
                sx={{
                  cursor: 'pointer',
                  '&.Mui-selected, &.Mui-selected:hover': { bgcolor: ACTIVE_TINT },
                }}
              >
                <TableCell
                  sx={{
                    fontWeight: applied ? 600 : undefined,
                    boxShadow: applied ? `inset ${ACCENT_WIDTH}px 0 0 ${ACTIVE_ACCENT}` : undefined,
                  }}
                >
                  {group.label}
                </TableCell>
                {cells(group.tally, total).map((cell, i) => (
                  <TableCell key={i} align='right'>
                    {cell}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Box>
  );
};

export const BattleLogSummary = ({
  summary,
  filters,
  onFilters,
}: {
  summary: BattleSummary;
  filters: Filters;
  onFilters: (filters: Filters) => void;
}) => {
  const [tab, setTab] = React.useState(0);
  const { total } = summary;
  const shown = TABS[tab];

  const apply = (group: SummaryGroup, applied: boolean) => {
    const next = { ...filters };
    for (const key of Object.keys(group.filters ?? {})) {
      delete next[key];
    }
    onFilters(applied ? next : { ...next, ...group.filters });
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 2 }}>
      <StatTiles total={total} />

      {summary.rewards.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
          <Typography variant='caption' sx={{ color: 'text.secondary', fontWeight: 500, mr: 0.5 }}>
            Rewards
          </Typography>
          {summary.rewards.map((r) => (
            <Tooltip
              key={`${r.type}|${r.subType ?? ''}`}
              title={`From ${battlesText(r.fights)}.${r.type === TOURNAMENT_POINTS ? ` ${TOURNAMENT_POINTS_NOTE}` : ''}${r.unsplit ? ` ${battlesText(r.unsplit)} of them, recorded before this was known, count the encounter's points too.` : ''}`}
            >
              <Chip
                size='small'
                variant='outlined'
                sx={{ borderColor: HAIRLINE, bgcolor: '#fff', ...tabularNums }}
                label={
                  <>
                    <Box component='span' sx={{ fontWeight: 600 }}>
                      {r.amount.toLocaleString()}
                    </Box>{' '}
                    {r.label}
                  </>
                }
              />
            </Tooltip>
          ))}
        </Box>
      )}

      <Paper variant='outlined' sx={{ borderColor: HAIRLINE, borderRadius: 3, overflow: 'hidden' }}>
        <Tabs
          value={tab}
          onChange={(_, next: number) => setTab(next)}
          variant='scrollable'
          sx={{ px: 1, borderBottom: `1px solid ${HAIRLINE}`, minHeight: 40 }}
        >
          {TABS.map((t) => (
            <Tab key={t.key} label={t.label} sx={{ minHeight: 40, py: 0.5, textTransform: 'none', fontWeight: 600 }} />
          ))}
        </Tabs>
        <GroupTable
          groups={summary[shown.key] as SummaryGroup[]}
          groupLabel={shown.groupLabel}
          columns={shown.columns}
          total={total}
          filters={filters}
          onApply={apply}
        />
        {shown.note && (
          <Typography variant='caption' component='p' sx={{ color: 'text.secondary', px: 2, py: 1 }}>
            {shown.note}
          </Typography>
        )}
      </Paper>
    </Box>
  );
};
