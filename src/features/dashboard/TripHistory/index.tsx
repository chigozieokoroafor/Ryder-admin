import { useCallback, useEffect, useRef, useState } from 'react';
import TripDetailPanel from '../TripDetailPanel';
import {
  DEFAULT_ENDED_TRIPS_META,
  fetchEndedTrips,
  fetchEndedTripsCount,
  fetchTotalAmountAccrued,
  mergeUniqueEndedTrips,
  type EndedTripsMeta,
  type HistoryTrip,
  type TotalAccruedMetricsData,
} from './util';

const ENDED_TRIPS_PAGE_LIMIT = 10;

export default function TripHistory() {
  const [historyTrips, setHistoryTrips] = useState<HistoryTrip[]>([]);
  const [meta, setMeta] = useState<EndedTripsMeta>(DEFAULT_ENDED_TRIPS_META);
  const [totalEndedTrips, setTotalEndedTrips] = useState<number | null>(null);
  const [accruedMetrics, setAccruedMetrics] = useState<TotalAccruedMetricsData | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [loadMoreError, setLoadMoreError] = useState<string>('');
  const [selectedTrip, setSelectedTrip] = useState<HistoryTrip | null>(null);

  const tableContainerRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const loadFirstPage = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setLoadMoreError('');
    try {
      const { trips, meta: nextMeta } = await fetchEndedTrips({
        page: 1,
        limit: ENDED_TRIPS_PAGE_LIMIT,
      });
      setHistoryTrips(trips);
      setMeta(nextMeta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load trip history.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadNextPage = useCallback(async () => {
    if (isLoading || isLoadingMore || meta.isLastPage || !meta.nextPage) return;

    setIsLoadingMore(true);
    setLoadMoreError('');
    try {
      const { trips, meta: nextMeta } = await fetchEndedTrips({
        page: meta.nextPage,
        limit: ENDED_TRIPS_PAGE_LIMIT,
      });
      setHistoryTrips((prev) => mergeUniqueEndedTrips(prev, trips));
      setMeta(nextMeta);
    } catch (err) {
      setLoadMoreError(err instanceof Error ? err.message : 'Unable to load more trips.');
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoading, isLoadingMore, meta.isLastPage, meta.nextPage]);

  useEffect(() => {
    void loadFirstPage();
    void fetchEndedTripsCount()
      .then((count) => setTotalEndedTrips(count))
      .catch((err) => {
        console.error('Failed to fetch ended trips count:', err);
      });
    void fetchTotalAmountAccrued()
      .then((metrics) => setAccruedMetrics(metrics))
      .catch((err) => {
        console.error('Failed to fetch total amount accrued:', err);
      });
  }, [loadFirstPage]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    const root = tableContainerRef.current;
    if (!sentinel || meta.isLastPage || !meta.nextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadNextPage();
        }
      },
      { root, rootMargin: '120px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadNextPage, meta.isLastPage, meta.nextPage, historyTrips.length]);

  const totalTrips = (totalEndedTrips ?? meta.totalCount).toLocaleString();
  const totalRevenue =
    accruedMetrics !== null
      ? `₦${accruedMetrics.totalAmountAccrued.toLocaleString()}`
      : '₦0';

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredTrips = normalizedQuery
    ? historyTrips.filter(
        (trip) =>
          trip.driver.toLowerCase().includes(normalizedQuery) ||
          trip.displayId.toLowerCase().includes(normalizedQuery) ||
          trip.sessionUid.toLowerCase().includes(normalizedQuery) ||
          trip.date.toLowerCase().includes(normalizedQuery)
      )
    : historyTrips;

  return (
    <div style={{ height: '100%', width: '100%', position: 'relative' }}>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', backgroundColor: 'white' }}>
        {/* Header */}
        <div className="dashboard-header" style={{ justifyContent: 'space-between', borderBottom: 'none', paddingBottom: '0.5rem' }}>
          <h1 className="dashboard-title" style={{ margin: 0 }}>
            Trip History
          </h1>
          <button className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '14px', height: '14px' }}>
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            <span style={{ color: '#111827', fontWeight: 500 }}>All Time</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '14px', height: '14px' }}>
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="stats-cards-row">
          <div className="stat-card">
            <div className="stat-card-header">
              <span>Total Trips</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9 22 9 12 15 12 15 22"></polyline>
              </svg>
            </div>
            <div className="stat-card-value">{totalTrips}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <span>Total Revenue Generated</span>
              <span style={{ color: '#9ca3af', fontWeight: 'bold' }}>₦</span>
            </div>
            <div className="stat-card-value">{totalRevenue}</div>
          </div>
        </div>

        {/* Search & Filter */}
        <div style={{ padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="input-group" style={{ margin: 0, width: '300px' }}>
            <div style={{ position: 'relative' }}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="#9ca3af"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px' }}
              >
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
              <input
                type="text"
                placeholder="Search"
                className="modal-select"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '36px', border: 'none', fontSize: '0.95rem' }}
              />
            </div>
          </div>

          <button style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', color: '#4b5563', fontSize: '0.85rem' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '14px', height: '14px' }}>
              <line x1="4" y1="21" x2="4" y2="14"></line>
              <line x1="4" y1="10" x2="4" y2="3"></line>
              <line x1="12" y1="21" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12" y2="3"></line>
              <line x1="20" y1="21" x2="20" y2="16"></line>
              <line x1="20" y1="12" x2="20" y2="3"></line>
              <line x1="1" y1="14" x2="7" y2="14"></line>
              <line x1="9" y1="8" x2="15" y2="8"></line>
              <line x1="17" y1="16" x2="23" y2="16"></line>
            </svg>
            Filter
          </button>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="empty-state" style={{ flex: 1 }}>
            <p className="empty-subtitle" style={{ marginBottom: 0 }}>
              Loading trip history...
            </p>
          </div>
        ) : error ? (
          <div className="empty-state" style={{ flex: 1 }}>
            <p className="form-error" style={{ marginTop: 0 }}>
              {error}
            </p>
            <button className="btn-primary" onClick={() => void loadFirstPage()}>
              Retry
            </button>
          </div>
        ) : historyTrips.length === 0 ? (
          <div className="empty-state" style={{ flex: 1 }}>
            <div className="empty-icon-wrapper" style={{ border: 'none', background: 'transparent', marginBottom: '0.5rem' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '64px', height: '64px' }}>
                <polyline points="1 4 1 10 7 10"></polyline>
                <polyline points="23 20 23 14 17 14"></polyline>
                <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10M23 14l-4.64 4.36A9 9 0 0 1 3.51 15"></path>
                <circle cx="12" cy="12" r="2"></circle>
              </svg>
            </div>
            <h2 className="empty-title">Your trip history will appear here</h2>
            <p className="empty-subtitle" style={{ maxWidth: '400px' }}>
              Once your drivers complete their first trips, you'll see a full record of the trip details and revenue here.
            </p>
          </div>
        ) : (
          <div ref={tableContainerRef} style={{ flex: 1, overflowY: 'auto' }}>
            <table className="trips-table">
              <thead>
                <tr>
                  <th style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    Trip ID{' '}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '12px', height: '12px' }}>
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </th>
                  <th>Date</th>
                  <th>Driver</th>
                  <th>Duration</th>
                  <th>Total Stops</th>
                  <th>Passengers</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {filteredTrips.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: '#6b7280', padding: '2rem' }}>
                      No trips match "{searchQuery}".
                    </td>
                  </tr>
                ) : (
                  filteredTrips.map((trip) => (
                    <tr
                      key={trip.sessionUid}
                      className="trip-row-hover"
                      onClick={() => setSelectedTrip(trip)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor:
                          selectedTrip?.sessionUid === trip.sessionUid ? '#f9fafb' : 'transparent',
                      }}
                    >
                      <td style={{ color: '#6b7280' }}>{trip.displayId}</td>
                      <td>{trip.date}</td>
                      <td style={{ fontWeight: 500 }}>{trip.driver}</td>
                      <td title={trip.durationString || undefined}>{trip.duration}</td>
                      <td>{trip.totalStops}</td>
                      <td>{trip.passengers}</td>
                      <td style={{ fontWeight: 500 }}>{trip.revenue}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Infinite scroll sentinel & status */}
            {!meta.isLastPage && meta.nextPage && (
              <div ref={loadMoreRef} style={{ padding: '1rem 0', textAlign: 'center' }}>
                {isLoadingMore ? (
                  <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>Loading more trips...</span>
                ) : loadMoreError ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="form-error" style={{ margin: 0 }}>{loadMoreError}</span>
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => void loadNextPage()}
                      style={{ color: '#111827', cursor: 'pointer' }}
                    >
                      Retry
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        )}
      </div>

      {selectedTrip && (
        <TripDetailPanel
          sessionUid={selectedTrip.sessionUid}
          fallbackDisplayId={selectedTrip.displayId}
          fallbackDriver={selectedTrip.driver}
          onClose={() => setSelectedTrip(null)}
        />
      )}
    </div>
  );
}
