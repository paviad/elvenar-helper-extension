import React from 'react';
import { Box, Paper, Tab, Table, TableBody, TableCell, TableHead, TableRow, Tabs, Typography } from '@mui/material';
import { Filters } from './battleColumns';
import { BattleSummary, lossPercentOf, SummaryGroup, Tally, winPercent } from './battleSummary';

const percentText = (value: number | undefined) => (value === undefined ? '' : `${value}%`);

const Figure = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <Box sx={{ minWidth: 70 }}>
    <Typography variant='caption' sx={{ color: 'text.secondary', display: 'block' }}>
      {label}
    </Typography>
    <Typography variant='h6' sx={{ lineHeight: 1.2 }}>
      {value}
    </Typography>
  </Box>
);

/** Whether the table already shows exactly this group's filters. */
const isApplied = (filters: Filters, group: SummaryGroup) =>
  !!group.filters &&
  Object.entries(group.filters).every(([key, filter]) => JSON.stringify(filters[key]) === JSON.stringify(filter));

const TABS: { key: keyof BattleSummary; label: string; groupLabel: string; note?: string }[] = [
  { key: 'byKind', label: 'Kind', groupLabel: 'Kind' },
  { key: 'byRound', label: 'Tournament rounds', groupLabel: 'Round' },
  { key: 'bySpireWave', label: 'Spire', groupLabel: 'Floor and wave' },
  {
    key: 'byTroopType',
    label: 'Your troops',
    groupLabel: 'Troop',
    note: 'Units sent and lost count only that troop; fights and wins count every fight it was in.',
  },
  {
    key: 'byEnemyClass',
    label: 'Enemy classes',
    groupLabel: 'Enemy class',
    note: 'Every fight against at least one squad of the class, with your whole army counted.',
  },
  { key: 'byDay', label: 'Days', groupLabel: 'Day' },
];

const GroupTable = ({
  groups,
  groupLabel,
  filters,
  onApply,
}: {
  groups: SummaryGroup[];
  groupLabel: string;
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
  const cells = (t: Tally) => [
    t.fights,
    t.won,
    percentText(winPercent(t)),
    t.sent.toLocaleString(),
    t.healed.toLocaleString(),
    t.unitsLost.toLocaleString(),
    percentText(lossPercentOf(t)),
    t.enemyUnits.toLocaleString(),
    t.enemyLost.toLocaleString(),
    t.reviveCost.toLocaleString(),
  ];
  return (
    <Box sx={{ maxHeight: 360, overflow: 'auto' }}>
      <Table size='small' stickyHeader sx={{ '& td, & th': { py: 0.25 } }}>
        <TableHead>
          <TableRow>
            {[
              groupLabel,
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
            ].map((h, i) => (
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
                onClick={() => onApply(group, applied)}
                title={applied ? 'Show all again' : 'Show only these battles'}
                sx={{ cursor: 'pointer', bgcolor: applied ? 'action.selected' : undefined }}
              >
                <TableCell>{group.label}</TableCell>
                {cells(group.tally).map((cell, i) => (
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
    <Paper variant='outlined' sx={{ mb: 2 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, p: 2, pb: 1 }}>
        <Figure label='Battles' value={total.fights.toLocaleString()} />
        <Figure label='Won' value={total.won.toLocaleString()} />
        <Figure label='Lost' value={total.lost.toLocaleString()} />
        <Figure label='Surrendered' value={total.surrendered.toLocaleString()} />
        <Figure label='Win %' value={percentText(winPercent(total)) || '-'} />
        <Figure label='Units sent' value={total.sent.toLocaleString()} />
        <Figure label='Killed' value={total.killed.toLocaleString()} />
        <Figure label='Healed' value={total.healed.toLocaleString()} />
        <Figure label='You lost' value={total.unitsLost.toLocaleString()} />
        <Figure label='Your loss %' value={percentText(lossPercentOf(total)) || '-'} />
        <Figure label='Enemy units' value={total.enemyUnits.toLocaleString()} />
        <Figure label='Enemy lost' value={total.enemyLost.toLocaleString()} />
        <Figure label='Revive cost' value={total.reviveCost.toLocaleString()} />
      </Box>
      {summary.rewards.length > 0 && (
        <Typography variant='body2' sx={{ px: 2, pb: 1 }}>
          <Box component='span' sx={{ color: 'text.secondary' }}>
            Rewards:
          </Box>{' '}
          {summary.rewards.map((r) => `${r.amount.toLocaleString()} ${r.label}`).join(' · ')}
        </Typography>
      )}
      <Tabs value={tab} onChange={(_, next: number) => setTab(next)} variant='scrollable' sx={{ px: 1 }}>
        {TABS.map((t) => (
          <Tab key={t.key} label={t.label} sx={{ minHeight: 40, py: 0.5 }} />
        ))}
      </Tabs>
      <GroupTable
        groups={summary[shown.key] as SummaryGroup[]}
        groupLabel={shown.groupLabel}
        filters={filters}
        onApply={apply}
      />
      {shown.note && (
        <Typography variant='caption' component='p' sx={{ color: 'text.secondary', px: 2, py: 1 }}>
          {shown.note}
        </Typography>
      )}
    </Paper>
  );
};
