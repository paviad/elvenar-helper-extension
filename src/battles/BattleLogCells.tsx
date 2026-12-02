import React from 'react';
import CancelIcon from '@mui/icons-material/Cancel';
import CastleIcon from '@mui/icons-material/Castle';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import FlagIcon from '@mui/icons-material/Flag';
import PublicIcon from '@mui/icons-material/Public';
import { Box, Chip, Tooltip } from '@mui/material';
import {
  BattleColumn,
  boostName,
  circumstanceParts,
  enemyLossPercent,
  formatCell,
  KIND_LABELS,
  LabelContext,
  lossPercent,
  MODE_LABELS,
  OUTCOME_LABELS,
  unitName,
} from './battleColumns';
import { boostText, groupUnits, percentText } from './battleFormat';
import { FigureWithBar, tabularNums, UnitChips } from './BattleLogVisuals';
import { BattleRecord, boostFor, boostShares, fightHealthBoost, HEALTH, STRENGTH } from './battleRecord';
import { HAIRLINE, outcomeColour, STATUS, SUCCESS_TEXT, TABLE_BAR_HEIGHT, tint } from './battleTheme';

const OUTCOME_ICONS: Record<BattleRecord['outcome'], typeof CheckCircleIcon> = {
  won: CheckCircleIcon,
  lost: CancelIcon,
  surrendered: FlagIcon,
};

const KIND_ICONS: Record<BattleRecord['kind'], typeof CheckCircleIcon> = {
  tournament: EmojiEventsIcon,
  worldMap: PublicIcon,
  spire: CastleIcon,
};

export const OutcomeChip = ({ outcome }: { outcome: BattleRecord['outcome'] }) => {
  const Icon = OUTCOME_ICONS[outcome];
  const colour = outcomeColour(outcome);
  return (
    <Chip
      size='small'
      icon={<Icon sx={{ fontSize: 16, color: `${colour} !important` }} />}
      label={OUTCOME_LABELS[outcome]}
      sx={{ height: 22, bgcolor: tint(colour, 0.12), color: 'text.primary', fontWeight: 500 }}
    />
  );
};

export const KindLabel = ({ kind }: { kind: BattleRecord['kind'] }) => {
  const Icon = KIND_ICONS[kind];
  return (
    <Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
      <Icon sx={{ fontSize: 18, color: 'text.secondary' }} />
      {KIND_LABELS[kind]}
    </Box>
  );
};

export const ModeChip = ({ mode }: { mode: BattleRecord['mode'] }) => (
  <Chip
    size='small'
    variant='outlined'
    label={MODE_LABELS[mode]}
    sx={{ height: 20, fontSize: 12, borderColor: HAIRLINE, color: 'text.secondary' }}
  />
);

const DateCell = ({ at }: { at: number }) => {
  const date = new Date(at);
  return (
    <Box sx={{ lineHeight: 1.25, ...tabularNums }}>
      <Box sx={{ fontWeight: 500 }}>{date.toLocaleDateString()}</Box>
      <Box sx={{ color: 'text.secondary', fontSize: 12 }}>{date.toLocaleTimeString()}</Box>
    </Box>
  );
};

/** Where a fight was, on two lines to keep the column narrow: the place, then the encounter, round or wave. */
const WhereCell = ({ record }: { record: BattleRecord }) => {
  const [place, ...details] = circumstanceParts(record);
  return (
    <Box sx={{ lineHeight: 1.25 }}>
      <Box>{place}</Box>
      {details.length > 0 && <Box sx={{ color: 'text.secondary', fontSize: 12 }}>{details.join(' · ')}</Box>}
    </Box>
  );
};

/** How the table shows a cell; columns without their own look are written as the CSV writes them. */
export const renderCell = (column: BattleColumn, record: BattleRecord, labels: LabelContext): React.ReactNode => {
  switch (column.key) {
    case 'at':
      return <DateCell at={record.at} />;
    case 'circumstance':
      return <WhereCell record={record} />;
    case 'kind':
      return <KindLabel kind={record.kind} />;
    case 'mode':
      return <ModeChip mode={record.mode} />;
    case 'outcome':
      return <OutcomeChip outcome={record.outcome} />;
    case 'troopTypes':
      return <UnitChips groups={groupUnits(record.player)} />;
    case 'enemyTypes':
      return <UnitChips groups={groupUnits(record.enemy)} />;
    case 'lossPercent': {
      const value = lossPercent(record);
      return (
        <FigureWithBar
          text={percentText(value)}
          percent={value}
          colour={STATUS.critical}
          height={TABLE_BAR_HEIGHT}
          width={40}
        />
      );
    }
    case 'enemyLossPercent': {
      const value = enemyLossPercent(record);
      return (
        <FigureWithBar
          text={percentText(value)}
          percent={value}
          colour={STATUS.good}
          height={TABLE_BAR_HEIGHT}
          width={40}
        />
      );
    }
    case 'attackBoost':
    case 'hpBoost': {
      const text = formatCell(column, record, labels);
      const value = column.value(record, labels);
      return (
        <Tooltip
          title={
            <BoostBreakdown record={record} labels={labels} action={column.key === 'attackBoost' ? STRENGTH : HEALTH} />
          }
        >
          <Box
            component='span'
            sx={{ color: typeof value === 'number' && value > 0 ? SUCCESS_TEXT : undefined, cursor: 'help' }}
          >
            {text}
          </Box>
        </Tooltip>
      );
    }
    case 'observedHp': {
      const text = formatCell(column, record, labels);
      const value = column.value(record, labels);
      const doubtful = record.player.some((unit) => fightHealthBoost(record, unit)?.confirmed === false);
      return (
        <Tooltip title={<HealthCheck record={record} />}>
          <Box
            component='span'
            sx={{ color: typeof value === 'number' && value > 0 ? SUCCESS_TEXT : undefined, cursor: 'help' }}
          >
            {text}
            {doubtful && ' ⚠'}
          </Box>
        </Tooltip>
      );
    }
    default:
      return formatCell(column, record, labels);
  }
};

/**
 * How each of the player's troop types came by its attack or HP boost: every boost that reaches it,
 * Spire benefits with the Spire wonder's multiplier, and the total the game fights with.
 */
const BoostBreakdown = ({ record, labels, action }: { record: BattleRecord; labels: LabelContext; action: string }) => {
  const types = [...new Map(record.player.map((unit) => [unit.unitTypeId, unit])).values()];
  return (
    <Box sx={{ py: 0.5 }}>
      {types.map((unit) => {
        const shares = boostShares(record, action, unit.unitTypeId);
        return (
          <Box key={unit.unitTypeId} sx={{ '& + &': { mt: 1 } }}>
            <Box sx={{ fontWeight: 700 }}>
              {unitName(unit)}: {boostText(boostFor(record, action, unit.unitTypeId)) || '+0%'}
            </Box>
            {shares.length === 0 && <Box>No boosts</Box>}
            {shares.map((share, index) => (
              <Box key={index} sx={{ display: 'flex', gap: 1.5, justifyContent: 'space-between' }}>
                <span>{boostName(labels, share.boost)}</span>
                <Box component='span' sx={{ whiteSpace: 'nowrap', ...tabularNums }}>
                  {share.factor === undefined
                    ? boostText(share.value)
                    : share.factor
                      ? `${boostText(share.boost.value)} × ${share.factor.toFixed(2)} = ${boostText(share.value)}`
                      : `${boostText(share.boost.value)}, not counted without the Spire wonder`}
                </Box>
              </Box>
            ))}
          </Box>
        );
      })}
    </Box>
  );
};

/** Each troop type's hitpoints in the fight against its base, and whether the listed HP boosts account for them. */
const HealthCheck = ({ record }: { record: BattleRecord }) => {
  const types = [...new Map(record.player.map((unit) => [unit.unitTypeId, unit])).values()];
  return (
    <Box sx={{ py: 0.5 }}>
      {types.map((unit) => {
        const check = fightHealthBoost(record, unit);
        return (
          <Box key={unit.unitTypeId} sx={{ '& + &': { mt: 1 } }}>
            <Box sx={{ fontWeight: 700 }}>
              {unitName(unit)}: {check ? boostText(check.value) || '+0%' : 'not known'}
            </Box>
            {check && (
              <Box>
                {unit.hitpoints} hitpoints against a base of {unit.baseHitpoints}.{' '}
                {check.confirmed
                  ? `The listed boosts, ${boostText(check.listed) || '+0%'}, give that once the game drops the fraction of a hitpoint.`
                  : `That is ${boostText(check.measured)}, which the listed boosts, ${boostText(check.listed) || '+0%'}, do not account for.`}
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
};
