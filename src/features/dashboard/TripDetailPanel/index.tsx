import { useCallback, useEffect, useState } from 'react';
import {
  fetchTripDetail,
  formatTripClockTime,
  formatTripDuration,
  type TripDetailData,
} from './util';

export interface TripDetailPanelProps {
  sessionUid: string;
  fallbackDisplayId?: string;
  fallbackDriver?: string;
  onClose: () => void;
}

export default function TripDetailPanel({
  sessionUid,
  fallbackDisplayId,
  fallbackDriver,
  onClose,
}: TripDetailPanelProps) {
  const [detail, setDetail] = useState<TripDetailData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchTripDetail(sessionUid);
      setDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load trip details.');
    } finally {
      setIsLoading(false);
    }
  }, [sessionUid]);

  useEffect(() => {
    let ignore = false;

    const run = async () => {
      setIsLoading(true);
      setError('');
      try {
        const data = await fetchTripDetail(sessionUid);
        if (!ignore) setDetail(data);
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Unable to load trip details.');
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    void run();
    return () => {
      ignore = true;
    };
  }, [sessionUid]);

  const displayId =
    fallbackDisplayId || `#${sessionUid.slice(0, 6).toUpperCase()}`;
  const driverName = detail?.driver?.name || fallbackDriver || 'Unknown Driver';
  const isLive = detail ? detail.endedAt === null : false;

  const revenueDisplay =
    typeof detail?.revenue === 'number' && !Number.isNaN(detail.revenue)
      ? `₦${detail.revenue.toLocaleString()}`
      : typeof detail?.revenue === 'string' && detail.revenue.trim()
        ? detail.revenue
        : null;

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div className="side-panel" onClick={(e) => e.stopPropagation()}>
        <div className="side-panel-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', color: '#111827' }}>
                Trip {displayId}
              </h2>
              {detail &&
                (isLive ? (
                  <span className="live-badge">
                    <span className="live-dot"></span> Live
                  </span>
                ) : (
                  <span className="driver-status-badge status-active" style={{ fontSize: '0.7rem', padding: '0.1rem 0.5rem' }}>
                    Completed
                  </span>
                ))}
            </div>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#6b7280' }}>{driverName}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close panel">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="side-panel-content">
          {isLoading ? (
            <div style={{ padding: '2rem 0', textAlign: 'center', color: '#6b7280', fontSize: '0.875rem' }}>
              Loading trip details...
            </div>
          ) : error ? (
            <div style={{ padding: '2rem 0', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
              <p className="form-error" style={{ margin: 0 }}>{error}</p>
              <button type="button" className="btn-primary" onClick={() => void loadDetail()}>
                Retry
              </button>
            </div>
          ) : detail ? (
            <>
              <div className="trip-timeline">
                <div className="timeline-start-node">
                  <div className="node-circle blue-hollow"></div>
                  <span className="node-time">
                    Started {formatTripClockTime(detail.startTime)}
                  </span>
                </div>

                {detail.stops.length > 0 ? (
                  <div className="timeline-items">
                    <div className="timeline-line"></div>

                    {detail.stops.map((stop, idx) => {
                      const isLatestStop = idx === detail.stops.length - 1;
                      return (
                        <div key={`${stop.stopLocationUid}-${idx}`} className="timeline-item">
                          <div className={`timeline-icon-wrap ${isLatestStop && isLive ? 'bg-white' : ''}`}>
                            {isLatestStop && isLive ? (
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#111827"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                style={{ width: '14px', height: '14px' }}
                              >
                                <rect x="3" y="4" width="18" height="14" rx="2"></rect>
                                <line x1="3" y1="10" x2="21" y2="10"></line>
                                <circle cx="7" cy="15" r="1"></circle>
                                <circle cx="17" cy="15" r="1"></circle>
                              </svg>
                            ) : (
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#9ca3af"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                style={{ width: '12px', height: '12px' }}
                              >
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                <circle cx="12" cy="10" r="3"></circle>
                              </svg>
                            )}
                          </div>
                          <div className="timeline-details">
                            <div className={`timeline-title ${isLatestStop ? 'font-semibold text-black' : ''}`}>
                              {stop.locationName}
                            </div>
                            <div className="timeline-stats">
                              <span className="stat-green">
                                ↑ {stop.passengerCount}{' '}
                                {stop.passengerCount === 1 ? 'passenger' : 'passengers'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.8125rem', color: '#6b7280', margin: '0.75rem 0 0 1.75rem' }}>
                    No stops recorded yet.
                  </p>
                )}

                {detail.endedAt && (
                  <div className="timeline-start-node" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
                    <div className="node-circle" style={{ borderColor: '#10b981', backgroundColor: '#10b981' }}></div>
                    <span className="node-time">
                      Ended {formatTripClockTime(detail.endedAt)}
                    </span>
                  </div>
                )}
              </div>

              <div className="revenue-card">
                <div className="revenue-header">
                  <span className="revenue-label">Trip Summary</span>
                  {revenueDisplay && <span className="currency-symbol">₦</span>}
                </div>
                {revenueDisplay && <div className="revenue-total">{revenueDisplay}</div>}

                <div className="revenue-divider"></div>

                <div className="revenue-row">
                  <span>Duration</span>
                  <span className="font-medium text-black">
                    {formatTripDuration(detail.duration, detail.durationString)}
                  </span>
                </div>
                <div className="revenue-row">
                  <span>Total stops</span>
                  <span className="font-medium text-black">{detail.stopsCount}</span>
                </div>
                <div className="revenue-row" style={{ marginBottom: 0 }}>
                  <span>Total passengers</span>
                  <span className="font-medium text-black">{detail.passengerCount}</span>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
