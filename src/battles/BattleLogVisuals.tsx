import React from 'react';
import { Box, Chip, Tooltip } from '@mui/material';
import { className } from './battleColumns';
import { UnitGroup } from './battleFormat';
import { BADGE_BG, BAR_GAP, BAR_RADIUS, classColour, GRIDLINE, HAIRLINE, STATUS } from './battleTheme';

/** Two crossed blades, drawn in the current text colour. */
export const CrossedSwords = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor' aria-hidden='true'>
    <g strokeLinecap='round'>
      <line x1='3' y1='3' x2='15' y2='15' strokeWidth='1.8' />
      <line x1='21' y1='3' x2='9' y2='15' strokeWidth='1.8' />
      <line x1='12.6' y1='17.4' x2='17.4' y2='12.6' strokeWidth='1.8' />
      <line x1='6.6' y1='12.6' x2='11.4' y2='17.4' strokeWidth='1.8' />
      <line x1='15' y1='15' x2='19' y2='19' strokeWidth='2.6' />
      <line x1='9' y1='15' x2='5' y2='19' strokeWidth='2.6' />
    </g>
    <circle cx='20' cy='20' r='1.5' fill='currentColor' stroke='none' />
    <circle cx='4' cy='20' r='1.5' fill='currentColor' stroke='none' />
  </svg>
);

export const tabularNums = { fontVariantNumeric: 'tabular-nums' } as const;

/** A unit class's colour, always next to its name or with it in a tooltip. */
export const ClassDot = ({ unitClass, size = 8 }: { unitClass: string | undefined; size?: number }) => (
  <Box
    component='span'
    sx={{
      display: 'inline-block',
      flexShrink: 0,
      width: size,
      height: size,
      borderRadius: '50%',
      bgcolor: classColour(unitClass),
    }}
  />
);

/** A thin bar filled to a percentage, on a light track. */
export const MeterBar = ({
  percent,
  colour,
  width = 48,
  height,
}: {
  percent: number | undefined;
  colour: string;
  width?: number | string;
  height: number;
}) => (
  <Box
    component='span'
    sx={{
      display: 'inline-block',
      flexShrink: 0,
      width,
      height,
      borderRadius: `${BAR_RADIUS}px`,
      bgcolor: GRIDLINE,
      overflow: 'hidden',
      verticalAlign: 'middle',
    }}
  >
    <Box
      component='span'
      sx={{
        display: 'block',
        height: '100%',
        width: `${Math.max(0, Math.min(100, percent ?? 0))}%`,
        borderRadius: `${BAR_RADIUS}px`,
        bgcolor: colour,
      }}
    />
  </Box>
);

/** A figure with its bar beside it, right-aligned for table cells. */
export const FigureWithBar = ({
  text,
  percent,
  colour,
  height,
  width,
}: {
  text: string;
  percent: number | undefined;
  colour: string;
  height: number;
  width?: number;
}) =>
  percent === undefined ? null : (
    <Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, ...tabularNums }}>
      <Box component='span' sx={{ minWidth: 40, textAlign: 'right' }}>
        {text}
      </Box>
      <MeterBar percent={percent} colour={colour} height={height} width={width} />
    </Box>
  );

/** One bar of several parts side by side, each as wide as its share; empty parts are left out. */
export const SegmentBar = ({
  parts,
  height,
}: {
  parts: { value: number; colour: string; label: string }[];
  height: number;
}) => {
  const shown = parts.filter((p) => p.value > 0);
  return (
    <Box sx={{ display: 'flex', gap: `${BAR_GAP}px`, height, width: '100%' }}>
      {shown.length === 0 && <Box sx={{ flex: 1, borderRadius: `${BAR_RADIUS}px`, bgcolor: GRIDLINE }} />}
      {shown.map((part) => (
        <Tooltip key={part.label} title={`${part.label}: ${part.value.toLocaleString()}`}>
          <Box sx={{ flex: `${part.value} 0 0`, minWidth: 3, borderRadius: `${BAR_RADIUS}px`, bgcolor: part.colour }} />
        </Tooltip>
      ))}
    </Box>
  );
};

/** A ring filled to a percentage, with the figure in the middle. */
export const RingMeter = ({ percent, size = 64 }: { percent: number | undefined; size?: number }) => {
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.max(0, Math.min(100, percent ?? 0)) / 100) * circumference;
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden='true'>
        <circle cx={size / 2} cy={size / 2} r={radius} fill='none' stroke={GRIDLINE} strokeWidth={stroke} />
        {filled > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill='none'
            stroke={STATUS.good}
            strokeWidth={stroke}
            strokeLinecap='round'
            strokeDasharray={`${filled} ${circumference}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 600,
          fontSize: 14,
          color: 'text.primary',
          ...tabularNums,
        }}
      >
        {percent === undefined ? '—' : `${Math.round(percent)}%`}
      </Box>
    </Box>
  );
};

export const LevelBadge = ({ level }: { level: number | undefined }) =>
  level === undefined ? null : (
    <Box
      component='span'
      sx={{
        px: 0.5,
        borderRadius: '4px',
        fontSize: 10,
        fontWeight: 700,
        lineHeight: '14px',
        bgcolor: BADGE_BG,
        color: 'text.secondary',
        ...tabularNums,
      }}
    >
      {level}
    </Box>
  );

const unitTitle = (group: UnitGroup) =>
  [
    group.name,
    className(group.unitClass) || 'Class not known',
    group.level !== undefined && `level ${group.level}`,
    group.squads > 1 && `${group.squads} squads`,
  ]
    .filter(Boolean)
    .join(' · ');

/** A unit type in a fight: its class colour, name, level and how many squads of it. */
export const UnitChip = ({ group }: { group: UnitGroup }) => (
  <Tooltip title={unitTitle(group)}>
    <Chip
      size='small'
      variant='outlined'
      sx={{ height: 22, borderColor: HAIRLINE, bgcolor: '#fff', '& .MuiChip-label': { px: 0.75 } }}
      label={
        <Box component='span' sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
          <ClassDot unitClass={group.unitClass} />
          <span>{group.name}</span>
          <LevelBadge level={group.level} />
          {group.squads > 1 && (
            <Box component='span' sx={{ color: 'text.secondary', fontWeight: 600, ...tabularNums }}>
              ×{group.squads}
            </Box>
          )}
        </Box>
      }
    />
  </Tooltip>
);

export const UnitChips = ({ groups }: { groups: UnitGroup[] }) => (
  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
    {groups.map((group) => (
      <UnitChip key={group.key} group={group} />
    ))}
  </Box>
);
