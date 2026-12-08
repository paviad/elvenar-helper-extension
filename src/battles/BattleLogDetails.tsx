import React from 'react';
import { Box, Chip, Paper, Typography } from '@mui/material';
import { formatDuration } from '../worldmap/worldMapStyle';
import {
  buildingLabel,
  circumstanceText,
  className,
  LabelContext,
  rewardLabel,
  SOURCE_LABELS,
  TOURNAMENT_POINTS_NOTE,
  unitName,
} from './battleColumns';
import { boostText, effectLabel, groupBoosts, survivalParts } from './battleFormat';
import { KindLabel, ModeChip, OutcomeChip } from './BattleLogCells';
import { ClassDot, LevelBadge, SegmentBar, tabularNums } from './BattleLogVisuals';
import {
  BattleBoost,
  BattleRecord,
  BattleUnitRecord,
  boostFor,
  fightHealthBoost,
  HEALTH,
  observedHealthBoost,
  SPIRE_BENEFITS,
  spireBenefitsFactor,
  STRENGTH,
  unitsKilled,
  unitsLost,
} from './battleRecord';
import {
  BANNER_FROM,
  BANNER_GRADIENT,
  classColour,
  HAIRLINE,
  STATUS,
  SUCCESS_TEXT,
  SURVIVAL_BAR_HEIGHT,
  tint,
  UNKNOWN_CLASS_COLOUR,
} from './battleTheme';

const cardSx = { p: 1.5, borderColor: HAIRLINE, borderRadius: 2, minWidth: 0 } as const;

const Muted = ({ children }: { children: React.ReactNode }) => (
  <Box component='span' sx={{ color: 'text.secondary' }}>
    {children}
  </Box>
);

/** The squad's figures beyond the bar, in one line of small print. */
const unitFacts = (unit: BattleUnitRecord, record: BattleRecord | undefined) => {
  const facts = [`Slot ${unit.slot}`, `died ${unitsKilled(unit).toLocaleString()}`];
  if (unit.healed) facts.push(`healed ${unit.healed.toLocaleString()}`);
  if (unit.hitpoints !== undefined) {
    facts.push(
      `HP ${unit.hitpoints.toLocaleString()}${unit.baseHitpoints !== undefined ? ` (base ${unit.baseHitpoints.toLocaleString()})` : ''}`,
    );
  }
  const check = record ? fightHealthBoost(record, unit) : undefined;
  const seen = observedHealthBoost(unit);
  if (record) {
    facts.push(`attack boost listed ${boostText(boostFor(record, STRENGTH, unit.unitTypeId)) || '+0%'}`);
  }
  if (check?.confirmed) {
    facts.push(`HP boost ${boostText(check.value) || '+0%'}, borne out by the fight`);
  } else if (check) {
    facts.push(`HP boost seen ${boostText(check.measured)} but listed ${boostText(check.listed) || '+0%'} ⚠`);
  } else if (seen !== undefined) {
    facts.push(`HP boost seen ${boostText(seen)}`);
  }
  return facts.join(' · ');
};

const SquadRow = ({ unit, record }: { unit: BattleUnitRecord; record?: BattleRecord }) => {
  const { survived, healed, lost } = survivalParts(unit);
  const colour = classColour(unit.unitClass);
  return (
    <Box sx={{ py: 0.75 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
        <ClassDot unitClass={unit.unitClass} size={10} />
        <Typography variant='body2' component='span' sx={{ fontWeight: 600 }}>
          {unitName(unit)}
        </Typography>
        <LevelBadge level={unit.level} />
        <Typography variant='caption' component='span' sx={{ color: 'text.secondary' }}>
          {className(unit.unitClass) || 'Class not known'}
          {unit.name && ` · ${unit.unitTypeId}`}
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Typography variant='body2' component='span' sx={tabularNums}>
          {unit.end.toLocaleString()} <Muted>/ {unit.start.toLocaleString()}</Muted>
        </Typography>
        <Typography
          variant='caption'
          component='span'
          sx={{ color: 'text.secondary', minWidth: 64, textAlign: 'right', ...tabularNums }}
        >
          {lost ? `${lost.toLocaleString()} lost` : 'none lost'}
        </Typography>
      </Box>
      <Box sx={{ my: 0.5 }}>
        <SegmentBar
          height={SURVIVAL_BAR_HEIGHT}
          parts={[
            { value: survived, colour, label: 'Survived' },
            { value: healed, colour: tint(colour, 0.45), label: 'Healed after the fight' },
            { value: lost, colour: tint(STATUS.critical, 0.4), label: 'Lost' },
          ]}
        />
      </Box>
      <Typography variant='caption' component='div' sx={{ color: 'text.secondary', ...tabularNums }}>
        {unitFacts(unit, record)}
      </Typography>
    </Box>
  );
};

const ArmyCard = ({ title, units, record }: { title: string; units: BattleUnitRecord[]; record?: BattleRecord }) => {
  const sent = units.reduce((n, u) => n + u.start, 0);
  const lost = units.reduce((n, u) => n + unitsLost(u), 0);
  return (
    <Paper variant='outlined' sx={cardSx}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 0.5 }}>
        <Typography variant='subtitle1' sx={{ fontWeight: 700, flexGrow: 1 }}>
          {title}
        </Typography>
        <Typography variant='body2' sx={{ color: 'text.secondary', ...tabularNums }}>
          {sent.toLocaleString()} sent · {lost.toLocaleString()} lost
          {sent > 0 && ` (${Math.round((lost / sent) * 1000) / 10}%)`}
        </Typography>
      </Box>
      {units.length === 0 ? (
        <Typography variant='body2' sx={{ color: 'text.secondary' }}>
          No squads recorded.
        </Typography>
      ) : (
        units.map((unit) => <SquadRow key={unit.slot} unit={unit} record={record} />)
      )}
    </Paper>
  );
};

const Swatch = ({ colour, label }: { colour: string; label: string }) => (
  <Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
    <Box component='span' sx={{ width: 14, height: 6, borderRadius: '4px', bgcolor: colour }} />
    {label}
  </Box>
);

const VsBadge = () => (
  <Box
    sx={{
      alignSelf: 'center',
      justifySelf: 'center',
      width: 40,
      height: 40,
      borderRadius: '50%',
      background: BANNER_GRADIENT,
      color: '#fff',
      fontWeight: 800,
      fontSize: 14,
      letterSpacing: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: `0 2px 6px ${tint(BANNER_FROM, 0.35)}`,
    }}
  >
    VS
  </Box>
);

const BoostCard = ({
  boost,
  names,
  labels,
  spireFactor,
}: {
  boost: BattleBoost;
  names: Map<string, string>;
  labels: LabelContext;
  /** What the Spire wonder multiplies Spire benefits by; absent when it is not built. */
  spireFactor?: number;
}) => {
  const origin = buildingLabel(labels, boost.origin);
  const title = boost.name || origin || effectLabel(boost.action);
  // A Spire benefit counts times the Spire wonder's factor, and the wonder's own figure is that factor.
  const scaled = boost.source === 'spire' && (boost.action === STRENGTH || boost.action === HEALTH);
  const valueText =
    boost.action === SPIRE_BENEFITS && boost.value !== undefined
      ? `×${boost.value.toFixed(2)}`
      : scaled && boost.value !== undefined
        ? boostText(boost.value * (spireFactor ?? 0))
        : boostText(boost.value);
  const details = [
    effectLabel(boost.action),
    scaled &&
      boost.value !== undefined &&
      (spireFactor !== undefined
        ? `${boostText(boost.value)} × ${spireFactor.toFixed(2)} from the Spire wonder`
        : `${boostText(boost.value)}, not counted without the Spire wonder`),
    origin && origin !== title && `from ${origin}`,
    boost.level !== undefined && `level ${boost.level}`,
    boost.stage !== undefined && `stage ${boost.stage}`,
    boost.appliesTo ? boost.appliesTo.map((id) => names.get(id) ?? id).join(', ') : 'all troops',
    boost.remainingSeconds !== undefined && `${formatDuration(boost.remainingSeconds)} left`,
  ].filter(Boolean);
  return (
    <Paper
      variant='outlined'
      sx={{ ...cardSx, p: 1, display: 'flex', gap: 1.25, alignItems: 'center', minWidth: 200, maxWidth: 360 }}
    >
      <Typography
        sx={{ fontWeight: 700, fontSize: 16, color: SUCCESS_TEXT, minWidth: 52, textAlign: 'right', ...tabularNums }}
      >
        {valueText || '?'}
      </Typography>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant='body2' sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography variant='caption' component='div' sx={{ color: 'text.secondary' }}>
          {details.join(' · ')}
        </Typography>
      </Box>
    </Paper>
  );
};

const Facts = ({ items }: { items: [string, React.ReactNode][] }) => (
  <Box
    component='dl'
    sx={{
      m: 0,
      display: 'grid',
      gridTemplateColumns: { xs: 'max-content 1fr', md: 'max-content 1fr max-content 1fr' },
      columnGap: 2,
      rowGap: 0.5,
      alignItems: 'center',
      '& dt': { color: 'text.secondary', fontSize: 13 },
      '& dd': { m: 0, fontSize: 14, ...tabularNums },
    }}
  >
    {items.map(([label, value]) => (
      <React.Fragment key={label}>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </React.Fragment>
    ))}
  </Box>
);

/** Everything the log knows of one fight. */
export const BattleLogDetails = ({ record, labels }: { record: BattleRecord; labels: LabelContext }) => {
  const names = new Map(record.player.map((u) => [u.unitTypeId, unitName(u)]));
  const facts: [string, React.ReactNode][] = [
    [
      'Fight',
      <Box key='fight' component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
        <KindLabel kind={record.kind} />
        <ModeChip mode={record.mode} />
        <OutcomeChip outcome={record.outcome} />
      </Box>,
    ],
    ['Where', circumstanceText(record)],
  ];
  if (record.tournament?.basePoints !== undefined) {
    facts.push(['Base points', record.tournament.basePoints.toLocaleString()]);
  }
  if (record.worldMap?.encountersDone !== undefined) {
    facts.push(['Encounters done before', record.worldMap.encountersDone]);
  }
  if (record.spire?.mapId) facts.push(['Spire map', record.spire.mapId]);
  if (record.rounds !== undefined) facts.push(['Rounds', record.rounds]);
  if (record.playerSquadSize !== undefined) facts.push(['Squad size', record.playerSquadSize.toLocaleString()]);
  if (record.chapter !== undefined) facts.push(['Chapter', record.chapter]);
  if (record.startedAt !== undefined) facts.push(['Opened', new Date(record.startedAt).toLocaleString()]);
  facts.push(['Result', new Date(record.at).toLocaleString()]);
  facts.push([
    'Battle id',
    `${record.battleId}${record.totalWaves > 1 ? ` (wave ${record.wave} of ${record.totalWaves})` : ''}`,
  ]);
  facts.push([
    'Revive cost',
    record.reviveCost === undefined ? <Muted>not given</Muted> : `${record.reviveCost.toLocaleString()} diamonds`,
  ]);
  const t = record.tournament;
  if (t && (t.encounterPoints !== undefined || t.fellowshipTotal !== undefined)) {
    const parts = [
      t.encounterPoints !== undefined &&
        `${(t.provincePoints ?? 0).toLocaleString()} for the round · ${t.encounterPoints.toLocaleString()} for the encounter, not counted`,
      t.fellowshipTotal !== undefined && `fellowship score after: ${t.fellowshipTotal.toLocaleString()}`,
    ].filter(Boolean);
    facts.push(['Tournament points', <span title={TOURNAMENT_POINTS_NOTE}>{parts.join(' · ')}</span>]);
  }
  facts.push([
    'Rewards',
    record.rewards === undefined ? (
      <Muted>not paid yet</Muted>
    ) : record.rewards.length === 0 ? (
      <Muted>none</Muted>
    ) : (
      <Box component='span' sx={{ display: 'inline-flex', flexWrap: 'wrap', gap: 0.5 }}>
        {record.rewards.map((r, i) => (
          <Chip
            key={i}
            size='small'
            variant='outlined'
            sx={{ height: 22, borderColor: HAIRLINE, bgcolor: '#fff' }}
            label={`${r.amount.toLocaleString()} ${rewardLabel(labels, r)}`}
          />
        ))}
      </Box>
    ),
  ]);

  return (
    <Box sx={{ py: 1.5, px: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Paper variant='outlined' sx={cardSx}>
        <Facts items={facts} />
      </Paper>

      <Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) auto minmax(0, 1fr)' },
            gap: 1.5,
          }}
        >
          <ArmyCard title='You' units={record.player} record={record} />
          <VsBadge />
          <ArmyCard title='Enemy' units={record.enemy} />
        </Box>
        <Box sx={{ display: 'flex', gap: 2, mt: 0.75, fontSize: 12, color: 'text.secondary' }}>
          <Swatch colour={UNKNOWN_CLASS_COLOUR} label='Survived, in the unit class colour' />
          <Swatch colour={tint(UNKNOWN_CLASS_COLOUR, 0.45)} label='Healed after the fight' />
          <Swatch colour={tint(STATUS.critical, 0.4)} label='Lost' />
        </Box>
      </Box>

      <Box>
        <Typography variant='subtitle2' sx={{ mb: 0.75 }}>
          Boosts running
        </Typography>
        {record.boosts.length === 0 ? (
          <Typography variant='body2' sx={{ color: 'text.secondary' }}>
            None.
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            {groupBoosts(record.boosts).map(({ source, boosts }) => (
              <Box key={source}>
                <Typography
                  variant='caption'
                  component='div'
                  sx={{ color: 'text.secondary', fontWeight: 600, mb: 0.5 }}
                >
                  {SOURCE_LABELS[source]}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {boosts.map((boost, index) => (
                    <BoostCard
                      key={index}
                      boost={boost}
                      names={names}
                      labels={labels}
                      spireFactor={spireBenefitsFactor(record)}
                    />
                  ))}
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
};
