/*
 * The battle log's colours and sizes, in one place so the tiles, the table and the details agree.
 */

/** Each unit class keeps its colour everywhere, so a class is recognised at a glance from page to page. */
export const CLASS_COLOURS: Record<string, string> = {
  light_melee: '#257de0',
  light_ranged: '#f47230',
  heavy_melee: '#00b894',
  heavy_ranged: '#f2a600',
  mage: '#ee7fac',
};

/** For a unit whose class the game did not say. */
export const UNKNOWN_CLASS_COLOUR = '#797e8d';

export const classColour = (unitClass: string | undefined) =>
  (unitClass && CLASS_COLOURS[unitClass]) || UNKNOWN_CLASS_COLOUR;

export const STATUS = {
  good: '#0aac23',
  critical: '#dc3c3d',
  warning: '#fbb315',
  /** Surrendered fights, which are neither won nor lost in battle. */
  neutral: '#989aa2',
};

/** Text for a good figure: dark enough to read, unlike the status green itself. */
export const SUCCESS_TEXT = '#006c10';

export const HAIRLINE = 'rgba(11,11,11,0.10)';
export const GRIDLINE = '#e7e7e7';
/** Behind small badges such as a unit's level. */
export const BADGE_BG = 'rgba(11,11,11,0.07)';
/** The background of table headers. */
export const HEADER_TINT = '#f4f2fa';

export const BANNER_FROM = '#1c2543';
export const BANNER_TO = '#3a2f5d';
export const BANNER_GRADIENT = `linear-gradient(120deg, ${BANNER_FROM} 0%, #282a52 55%, ${BANNER_TO} 100%)`;
/** The left edge of the summary row the table is filtered by, in the banner's colour. */
export const ACTIVE_ACCENT = BANNER_TO;

export const BAR_RADIUS = 4;
/** Between adjacent segments of one bar. */
export const BAR_GAP = 2;
export const TABLE_BAR_HEIGHT = 4;
export const SUMMARY_BAR_HEIGHT = 6;
export const SURVIVAL_BAR_HEIGHT = 8;
export const ACCENT_WIDTH = 3;

/** A `#rrggbb` colour at a given opacity. */
export const tint = (hex: string, alpha: number) =>
  `${hex}${Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')}`;

/** Behind the summary row the table is filtered by. */
export const ACTIVE_TINT = tint(ACTIVE_ACCENT, 0.07);

export const outcomeColour = (outcome: 'won' | 'lost' | 'surrendered') =>
  outcome === 'won' ? STATUS.good : outcome === 'lost' ? STATUS.critical : STATUS.neutral;
