import React from 'react';
import { TRADE_CENTER_MAX_LEVEL } from './magicalManufacturing';

// --- Types ---
interface FaControlPanelProps {
  mmEnchantmentEnabled: boolean;
  onToggleMmEnchantment: (enabled: boolean) => void;
  /** The Elvenar Trade Center level the enchantment is reckoned at. */
  tradeCenterLevel: number;
  /** The Trade Center's level in the city, 0 without one. */
  cityTradeCenterLevel: number;
  onTradeCenterLevelChange: (level: number) => void;
  /** The enchantment's whole boost in percent, once the city has been read. */
  mmBoostPercent: number | undefined;
}

const FaControlPanel: React.FC<FaControlPanelProps> = ({
  mmEnchantmentEnabled,
  onToggleMmEnchantment,
  tradeCenterLevel,
  cityTradeCenterLevel,
  onTradeCenterLevelChange,
  mmBoostPercent,
}) => {
  const handleLevelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const level = Math.round(Number(e.target.value));
    onTradeCenterLevelChange(Math.min(Math.max(Number.isFinite(level) ? level : 0, 0), TRADE_CENTER_MAX_LEVEL));
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <h3 style={styles.title}>Configuration</h3>
      </div>

      <div style={styles.body}>
        {/* Toggle Row */}
        <div style={styles.row}>
          <div style={styles.labelGroup}>
            <span style={styles.labelText}>Assume MM Enchantment</span>
            <span style={styles.helperText}>
              Apply Magical Manufacturing{mmBoostPercent !== undefined ? ` (+${mmBoostPercent}%)` : ''}
            </span>
          </div>

          {/* Custom Toggle Switch */}
          <label style={styles.switchContainer}>
            <input
              type='checkbox'
              checked={mmEnchantmentEnabled}
              onChange={(e) => onToggleMmEnchantment(e.target.checked)}
              style={styles.switchInput}
            />
            <span
              style={{
                ...styles.switchTrack,
                backgroundColor: mmEnchantmentEnabled ? '#1976d2' : '#b0b0b0',
              }}
            >
              <span
                style={{
                  ...styles.switchThumb,
                  transform: mmEnchantmentEnabled ? 'translateX(20px)' : 'translateX(0px)',
                }}
              />
            </span>
          </label>
        </div>

        <div style={styles.divider} />

        {/* Slider Row */}
        <div style={styles.sliderRow}>
          <div style={styles.labelGroup}>
            <span style={styles.labelText}>Elvenar Trade Center</span>
            <span style={styles.valueDisplay}>{tradeCenterLevel ? `Level ${tradeCenterLevel}` : 'None'}</span>
            <span style={styles.helperText}>
              {cityTradeCenterLevel ? `Level ${cityTradeCenterLevel} in your city` : 'Not in your city'}
              {tradeCenterLevel !== cityTradeCenterLevel && (
                <>
                  {' · '}
                  <button
                    type='button'
                    style={styles.linkButton}
                    onClick={() => onTradeCenterLevelChange(cityTradeCenterLevel)}
                  >
                    get level from city
                  </button>
                </>
              )}
            </span>
          </div>

          <div style={styles.controlsContainer}>
            {/* Range Slider */}
            <input
              type='range'
              min='0'
              max={TRADE_CENTER_MAX_LEVEL}
              value={tradeCenterLevel}
              onChange={handleLevelChange}
              style={styles.slider}
            />

            {/* Numeric Input */}
            <div style={styles.inputWrapper}>
              <input
                type='number'
                min='0'
                max={TRADE_CENTER_MAX_LEVEL}
                value={tradeCenterLevel}
                onChange={handleLevelChange}
                style={styles.numberInput}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- CSS Styles ---
const styles: Record<string, React.CSSProperties> = {
  card: {
    fontFamily: 'system-ui, -apple-system, sans-serif',
    backgroundColor: '#fff',
    borderRadius: '12px',
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    border: '1px solid #e2e8f0',
    overflow: 'hidden',
    width: '100%',
    maxWidth: '400px',
    margin: '0 auto',
  },
  header: {
    padding: '16px 24px',
    borderBottom: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
  },
  title: {
    margin: 0,
    fontSize: '16px',
    fontWeight: '700',
    color: '#0f172a',
  },
  body: {
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  labelGroup: {
    display: 'flex',
    flexDirection: 'column',
  },
  labelText: {
    fontSize: '14px',
    fontWeight: 500,
    color: '#1e293b',
  },
  helperText: {
    fontSize: '12px',
    color: '#64748b',
    marginTop: '2px',
  },
  linkButton: {
    background: 'none',
    border: 'none',
    padding: 0,
    color: '#1a74d1',
    cursor: 'pointer',
    fontSize: '12px',
    textDecoration: 'underline',
  },
  divider: {
    height: '1px',
    backgroundColor: '#e2e8f0',
    width: '100%',
  },

  // --- Custom Switch Styles ---
  switchContainer: {
    position: 'relative',
    display: 'inline-block',
    width: '42px',
    height: '24px',
    cursor: 'pointer',
  },
  switchInput: {
    opacity: 0,
    width: 0,
    height: 0,
  },
  switchTrack: {
    position: 'absolute',
    cursor: 'pointer',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    transition: 'background-color .3s',
    borderRadius: '24px',
  },
  switchThumb: {
    position: 'absolute',
    content: '""',
    height: '18px',
    width: '18px',
    left: '3px',
    bottom: '3px',
    backgroundColor: 'white',
    transition: '.3s',
    borderRadius: '50%',
    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
  },

  // --- Slider Section ---
  sliderRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  valueDisplay: {
    fontSize: '13px',
    fontWeight: '700',
    color: '#3b82f6',
    marginTop: '2px',
  },
  controlsContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  slider: {
    flexGrow: 1,
    height: '4px',
    borderRadius: '2px',
    background: '#e2e8f0',
    outline: 'none',
    cursor: 'pointer',
    accentColor: '#1976d2',
  },
  inputWrapper: {
    display: 'flex',
    alignItems: 'center',
    border: '1px solid #cbd5e1',
    borderRadius: '4px',
    padding: '4px 8px',
    width: '70px',
    transition: 'border-color 0.2s',
  },
  numberInput: {
    border: 'none',
    outline: 'none',
    width: '100%',
    fontSize: '14px',
    fontWeight: 500,
    color: '#1e293b',
    textAlign: 'right',
  },
};

export default FaControlPanel;
