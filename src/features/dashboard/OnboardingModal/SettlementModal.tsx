import { useEffect, useState, type ChangeEvent } from 'react';
import {
  fetchSettlementConfiguration,
  PAYOUT_DAY_OPTIONS,
  saveSettlementConfiguration,
  SETTLEMENT_FREQUENCY_OPTIONS,
  toOptionLabel,
} from './util';

export interface SettlementModalProps {
  onSave: () => void;
}

const clampPercentage = (val: number): number => Math.min(100, Math.max(0, val));

export default function SettlementModal({ onSave }: SettlementModalProps) {
  const [frequency, setFrequency] = useState<string>('weekly');
  const [payoutDay, setPayoutDay] = useState<string>('monday');
  const [driverPercentage, setDriverPercentage] = useState<number | ''>(60);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');

  useEffect(() => {
    let ignore = false;

    const loadConfiguration = async () => {
      setIsLoading(true);
      setLoadError('');
      try {
        const { isConfigured, configuration } = await fetchSettlementConfiguration();
        if (ignore) return;

        if (isConfigured && configuration) {
          if (configuration.settlementFrequency) {
            setFrequency(configuration.settlementFrequency.toLowerCase());
          }
          if (configuration.payoutDay) {
            setPayoutDay(configuration.payoutDay.toLowerCase());
          }
          if (typeof configuration.driverSplitPercentage === 'number') {
            setDriverPercentage(clampPercentage(configuration.driverSplitPercentage));
          }
        }
      } catch (err) {
        if (ignore) return;
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load settlement configuration.'
        );
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    void loadConfiguration();

    return () => {
      ignore = true;
    };
  }, []);

  const numericDriverPct = driverPercentage === '' ? 0 : driverPercentage;
  const orgPercentage = 100 - numericDriverPct;

  // Make sure values returned by the API always have a matching option
  const frequencyOptions = SETTLEMENT_FREQUENCY_OPTIONS.some((o) => o.value === frequency)
    ? SETTLEMENT_FREQUENCY_OPTIONS
    : [...SETTLEMENT_FREQUENCY_OPTIONS, { value: frequency, label: toOptionLabel(frequency) }];

  const payoutDayOptions = PAYOUT_DAY_OPTIONS.some((o) => o.value === payoutDay)
    ? PAYOUT_DAY_OPTIONS
    : [...PAYOUT_DAY_OPTIONS, { value: payoutDay, label: toOptionLabel(payoutDay) }];

  const handleSliderChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    setDriverPercentage(clampPercentage(isNaN(val) ? 0 : val));
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (isNaN(val)) {
      setDriverPercentage('');
      return;
    }
    setDriverPercentage(clampPercentage(val));
  };

  const handleInputBlur = () => {
    if (driverPercentage === '') setDriverPercentage(0);
  };

  const handleSave = async () => {
    setSaveError('');
    setIsSaving(true);
    try {
      await saveSettlementConfiguration(frequency, payoutDay, numericDriverPct);
      onSave();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save settlement configuration.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isBusy = isLoading || isSaving;

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        <div className="modal-header">
          <h2 className="modal-title">Settlement configuration</h2>
          <p className="modal-subtitle">Configure how and when earnings are paid.</p>
        </div>

        <div className="modal-divider"></div>

        <div className="modal-content">
          {loadError && <p className="form-error" style={{ marginTop: 0 }}>{loadError}</p>}

          <div className="config-section">
            <h3 className="section-title">Settlement Cycle</h3>
            <div className="form-row">
              <div className="input-group">
                <label className="section-label">Settlement Frequency</label>
                <div className="select-wrapper">
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="modal-select"
                    disabled={isBusy}
                  >
                    {frequencyOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="input-group">
                <label className="section-label">Payout Day</label>
                <div className="select-wrapper">
                  <select
                    value={payoutDay}
                    onChange={(e) => setPayoutDay(e.target.value)}
                    className="modal-select"
                    disabled={isBusy}
                  >
                    {payoutDayOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-divider"></div>

          <div className="config-section">
            <h3 className="section-title">Settlement Percentage Split</h3>

            <div className="split-header">
              <p className="split-desc">
                Drag the slider or type the driver's percentage. The organization's share adjusts automatically.
              </p>
              <div className="percentage-input-wrapper">
                <input
                  type="number"
                  value={driverPercentage}
                  onChange={handleInputChange}
                  onBlur={handleInputBlur}
                  className="percentage-input"
                  disabled={isBusy}
                />
                <span className="percentage-symbol">%</span>
              </div>
            </div>

            <div className="slider-container">
              <input
                type="range"
                min={0}
                max={100}
                value={numericDriverPct}
                onChange={handleSliderChange}
                className="percentage-slider"
                disabled={isBusy}
                style={{
                  background: `linear-gradient(to right, #1f4b7a ${numericDriverPct}%, #e5e7eb ${numericDriverPct}%)`,
                }}
              />
              <span className="slider-ratio">
                {numericDriverPct}% / {orgPercentage}%
              </span>
            </div>

            <div className="split-footer">
              <div className="split-item">
                <span className="split-label">Driver receives</span>
                <span className="split-value">{numericDriverPct}%</span>
              </div>
              <div className="split-item text-right">
                <span className="split-label">Organisation receives</span>
                <span className="split-value">{orgPercentage}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ marginTop: '1rem', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
          {saveError && (
            <p className="form-error" style={{ margin: 0, alignSelf: 'stretch' }}>
              {saveError}
            </p>
          )}
          <button className="btn-primary" onClick={handleSave} disabled={isBusy}>
            {isLoading ? 'Loading...' : isSaving ? 'Saving...' : 'Save configuration'}
          </button>
        </div>
      </div>
    </div>
  );
}
