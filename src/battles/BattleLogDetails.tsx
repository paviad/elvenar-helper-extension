import React from 'react';
import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { formatDuration } from '../worldmap/worldMapStyle';
import {
  buildingLabel,
  circumstanceText,
  className,
  KIND_LABELS,
  LabelContext,
  MODE_LABELS,
  OUTCOME_LABELS,
  rewardLabel,
  SOURCE_LABELS,
  unitName,
} from './battleColumns';
import {
  BattleRecord,
  BattleUnitRecord,
  boostFor,
  HEALTH,
  observedHealthBoost,
  STRENGTH,
  unitsKilled,
  unitsLost,
} from './battleRecord';

const asPercent = (fraction: number | undefined) =>
  fraction === undefined ? '' : `${fraction > 0 ? '+' : ''}${Math.round(fraction * 1000) / 10}%`;

const smallTableSx = { '& td, & th': { py: 0.25, px: 1, whiteSpace: 'nowrap' } };

const ArmyTable = ({ title, units, record }: { title: string; units: BattleUnitRecord[]; record?: BattleRecord }) => (
  <Box sx={{ mb: 2 }}>
    <Typography variant='subtitle2'>{title}</Typography>
    <Table size='small' sx={smallTableSx}>
      <TableHead>
        <TableRow>
          <TableCell align='right'>Slot</TableCell>
          <TableCell>Unit</TableCell>
          <TableCell>Class</TableCell>
          <TableCell align='right'>Level</TableCell>
          <TableCell align='right'>Start</TableCell>
          <TableCell align='right'>End</TableCell>
          <TableCell align='right'>Died</TableCell>
          <TableCell align='right'>Healed</TableCell>
          <TableCell align='right'>Lost</TableCell>
          <TableCell align='right'>HP (base)</TableCell>
          <TableCell align='right'>HP boost seen</TableCell>
          {record && <TableCell align='right'>Attack boost listed</TableCell>}
          {record && <TableCell align='right'>HP boost listed</TableCell>}
        </TableRow>
      </TableHead>
      <TableBody>
        {units.map((unit) => (
          <TableRow key={unit.slot}>
            <TableCell align='right'>{unit.slot}</TableCell>
            <TableCell>
              {unitName(unit)}{' '}
              {unit.name && (
                <Box component='span' sx={{ color: 'text.secondary' }}>
                  {unit.unitTypeId}
                </Box>
              )}
            </TableCell>
            <TableCell>{className(unit.unitClass)}</TableCell>
            <TableCell align='right'>{unit.level ?? ''}</TableCell>
            <TableCell align='right'>{unit.start}</TableCell>
            <TableCell align='right'>{unit.end}</TableCell>
            <TableCell align='right'>{unitsKilled(unit)}</TableCell>
            <TableCell align='right'>{unit.healed || ''}</TableCell>
            <TableCell align='right'>{unitsLost(unit)}</TableCell>
            <TableCell align='right'>
              {unit.hitpoints ?? ''}
              {unit.baseHitpoints !== undefined && ` (${unit.baseHitpoints})`}
            </TableCell>
            <TableCell align='right'>{asPercent(observedHealthBoost(unit))}</TableCell>
            {record && <TableCell align='right'>{asPercent(boostFor(record, STRENGTH, unit.unitTypeId))}</TableCell>}
            {record && <TableCell align='right'>{asPercent(boostFor(record, HEALTH, unit.unitTypeId))}</TableCell>}
          </TableRow>
        ))}
        <TableRow sx={{ '& td': { fontWeight: 'bold' } }}>
          <TableCell />
          <TableCell>Total</TableCell>
          <TableCell />
          <TableCell />
          <TableCell align='right'>{units.reduce((n, u) => n + u.start, 0)}</TableCell>
          <TableCell align='right'>{units.reduce((n, u) => n + u.end, 0)}</TableCell>
          <TableCell align='right'>{units.reduce((n, u) => n + unitsKilled(u), 0)}</TableCell>
          <TableCell align='right'>{units.reduce((n, u) => n + u.healed, 0) || ''}</TableCell>
          <TableCell align='right'>{units.reduce((n, u) => n + unitsLost(u), 0)}</TableCell>
          <TableCell colSpan={record ? 4 : 2} />
        </TableRow>
      </TableBody>
    </Table>
  </Box>
);

const Fact = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <Typography variant='body2' component='div'>
    <Box component='span' sx={{ color: 'text.secondary' }}>
      {label}:
    </Box>{' '}
    {children}
  </Typography>
);

/** Everything the log knows of one fight. */
export const BattleLogDetails = ({ record, labels }: { record: BattleRecord; labels: LabelContext }) => {
  const names = new Map(record.player.map((u) => [u.unitTypeId, unitName(u)]));
  return (
    <Box sx={{ py: 1.5, px: 1 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 0.5, mb: 2 }}>
        <Fact label='Fight'>
          {KIND_LABELS[record.kind]}, {MODE_LABELS[record.mode].toLowerCase()},{' '}
          {OUTCOME_LABELS[record.outcome].toLowerCase()}
        </Fact>
        <Fact label='Where'>{circumstanceText(record)}</Fact>
        {record.tournament?.basePoints !== undefined && (
          <Fact label='Base points'>{record.tournament.basePoints.toLocaleString()}</Fact>
        )}
        {record.worldMap?.encountersDone !== undefined && (
          <Fact label='Encounters done before'>{record.worldMap.encountersDone}</Fact>
        )}
        {record.spire?.mapId && <Fact label='Spire map'>{record.spire.mapId}</Fact>}
        {record.rounds !== undefined && <Fact label='Rounds'>{record.rounds}</Fact>}
        {record.playerSquadSize !== undefined && <Fact label='Squad size'>{record.playerSquadSize}</Fact>}
        {record.chapter !== undefined && <Fact label='Chapter'>{record.chapter}</Fact>}
        <Fact label='Revive cost'>
          {record.reviveCost === undefined ? 'not given' : `${record.reviveCost} diamonds`}
        </Fact>
        <Fact label='Battle id'>
          {record.battleId}
          {record.totalWaves > 1 && ` (wave ${record.wave} of ${record.totalWaves})`}
        </Fact>
        {record.startedAt !== undefined && <Fact label='Opened'>{new Date(record.startedAt).toLocaleString()}</Fact>}
        <Fact label='Result'>{new Date(record.at).toLocaleString()}</Fact>
        <Fact label='Rewards'>
          {record.rewards === undefined
            ? 'not paid yet'
            : record.rewards.length === 0
              ? 'none'
              : record.rewards.map((r) => `${r.amount.toLocaleString()} ${rewardLabel(labels, r)}`).join(', ')}
        </Fact>
      </Box>

      <ArmyTable title='Your army' units={record.player} record={record} />
      <ArmyTable title='Enemy army' units={record.enemy} />

      <Typography variant='subtitle2'>Boosts running</Typography>
      {record.boosts.length === 0 ? (
        <Typography variant='body2' sx={{ color: 'text.secondary' }}>
          None.
        </Typography>
      ) : (
        <Table size='small' sx={smallTableSx}>
          <TableHead>
            <TableRow>
              <TableCell>Source</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>From</TableCell>
              <TableCell align='right'>Level</TableCell>
              <TableCell>Effect</TableCell>
              <TableCell align='right'>Value</TableCell>
              <TableCell>Applies to</TableCell>
              <TableCell align='right'>Time left</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {record.boosts.map((boost, index) => (
              <TableRow key={index}>
                <TableCell>{SOURCE_LABELS[boost.source] ?? boost.source}</TableCell>
                <TableCell>{boost.name ?? ''}</TableCell>
                <TableCell>{buildingLabel(labels, boost.origin) ?? ''}</TableCell>
                <TableCell align='right'>
                  {boost.level ?? ''}
                  {boost.stage !== undefined && ` (stage ${boost.stage})`}
                </TableCell>
                <TableCell>{boost.action}</TableCell>
                <TableCell align='right'>{asPercent(boost.value)}</TableCell>
                <TableCell sx={{ whiteSpace: 'normal !important' }}>
                  {boost.appliesTo ? boost.appliesTo.map((id) => names.get(id) ?? id).join(', ') : 'All'}
                </TableCell>
                <TableCell align='right'>
                  {boost.remainingSeconds === undefined ? '' : formatDuration(boost.remainingSeconds)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Box>
  );
};
