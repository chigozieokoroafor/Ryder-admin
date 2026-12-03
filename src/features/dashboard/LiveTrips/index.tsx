import { useCallback, useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { DashboardOutletContext } from '../DashboardLayout/util';
import TripDetailPanel from '../TripDetailPanel';
import {
  DEFAULT_ACTIVE_TRIPS_META,
  fetchActiveTrips,
  mergeUniqueTrips,
  type ActiveTripsMeta,
  type LiveTrip,
} from './util';

const LIVE_TRIPS_PAGE_LIMIT = 10;

export default function LiveTrips() {
  const context = useOutletContext<DashboardOutletContext | undefined>();
  const setLiveTripsCount = context?.setLiveTripsCount;

  const [liveTrips, setLiveTrips] = useState<LiveTrip[]>([]);
  const [meta, setMeta] = useState<ActiveTripsMeta>(DEFAULT_ACTIVE_TRIPS_META);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [loadMoreError, setLoadMoreError] = useState<string>('');
  const [selectedTrip, setSelectedTrip] = useState<LiveTrip | null>(null);

  const tableContainerRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const loadFirstPage = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setLoadMoreError('');
    try {
      const { trips, meta: nextMeta } = await fetchActiveTrips({
        page: 1,
        limit: LIVE_TRIPS_PAGE_LIMIT,
      });
      setLiveTrips(trips);
      setMeta(nextMeta);
      setLiveTripsCount?.(nextMeta.totalCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load live trips.');
    } finally {
      setIsLoading(false);
    }
  }, [setLiveTripsCount]);

  const loadNextPage = useCallback(async () => {
    if (isLoading || isLoadingMore || meta.isLastPage || !meta.nextPage) return;

    setIsLoadingMore(true);
    setLoadMoreError('');
    try {
      const { trips, meta: nextMeta } = await fetchActiveTrips({
        page: meta.nextPage,
        limit: LIVE_TRIPS_PAGE_LIMIT,
      });
      setLiveTrips((prev) => mergeUniqueTrips(prev, trips));
      setMeta(nextMeta);
      setLiveTripsCount?.(nextMeta.totalCount);
    } catch (err) {
      setLoadMoreError(err instanceof Error ? err.message : 'Unable to load more live trips.');
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoading, isLoadingMore, meta.isLastPage, meta.nextPage, setLiveTripsCount]);

  useEffect(() => {
    void loadFirstPage();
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
  }, [loadNextPage, meta.isLastPage, meta.nextPage, liveTrips.length]);

  const getFormattedDate = (): string => {
    const date = new Date();
    const day = date.toLocaleDateString('en-US', { weekday: 'long' });
    const dom = date.getDate();
    const isTeen = dom % 100 - (dom % 10) === 10;
    const suffix = ['th', 'st', 'nd', 'rd'][isTeen || dom % 10 > 3 ? 0 : dom % 10];
    const month = date.toLocaleDateString('en-US', { month: 'long' });
    const year = date.getFullYear();
    const time = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }).replace(' ', '');
    return `${day}, ${dom}${suffix} ${month}, ${year} • ${time}`;
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredTrips = normalizedQuery
    ? liveTrips.filter(
        (trip) =>
          trip.driver.toLowerCase().includes(normalizedQuery) ||
          trip.displayId.toLowerCase().includes(normalizedQuery) ||
          trip.sessionUid.toLowerCase().includes(normalizedQuery)
      )
    : liveTrips;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', backgroundColor: 'white', position: 'relative' }}>
      {/* Header */}
      <div className="dashboard-header" style={{ justifyContent: 'space-between', borderBottom: 'none', paddingBottom: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <h1 className="dashboard-title" style={{ margin: 0 }}>
            Live Trips
          </h1>
          {meta.totalCount > 0 && (
            <span className="count-badge" style={{ marginTop: '2px' }}>
              {meta.totalCount}
            </span>
          )}
        </div>
        <div style={{ color: '#6b7280', fontSize: '0.875rem' }}>{getFormattedDate()}</div>
      </div>

      {/* Search */}
      <div style={{ padding: '0 2rem 1rem 2rem', borderBottom: '1px solid #f3f4f6' }}>
        <div className="input-group" style={{ margin: 0 }}>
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
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="empty-state" style={{ flex: 1 }}>
          <p className="empty-subtitle" style={{ marginBottom: 0 }}>
            Loading live trips...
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
      ) : liveTrips.length === 0 ? (
        <div className="empty-state" style={{ flex: 1 }}>
          <div className="empty-icon-wrapper" style={{ border: 'none', background: 'transparent', marginBottom: '0.5rem' }}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#9ca3af"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ width: '64px', height: '64px' }}
            >
              <path d="M12 20v-2"></path>
              <path d="M9 14a3 3 0 0 1 6 0"></path>
              <path d="M6 11a7 7 0 0 1 12 0"></path>
              <path d="M3 8a11 11 0 0 1 18 0"></path>
            </svg>
          </div>
          <h2 className="empty-title">No live trips</h2>
          <p className="empty-subtitle">Live trips will appear here as drivers start their route.</p>
        </div>
      ) : (
        <div ref={tableContainerRef} style={{ flex: 1, overflowY: 'auto' }}>
          <table className="trips-table">
            <thead>
              <tr>
                <th>Trip ID</th>
                <th>Driver</th>
                <th>Departed</th>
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
                    No live trips match "{searchQuery}".
                  </td>
                </tr>
              ) : (
                filteredTrips.map((trip) => (
                  <tr
                    key={trip.sessionUid}
                    onClick={() => setSelectedTrip(trip)}
                    style={{
                      cursor: 'pointer',
                      backgroundColor:
                        selectedTrip?.sessionUid === trip.sessionUid ? '#f9fafb' : 'transparent',
                    }}
                    className="trip-row-hover"
                  >
                    <td style={{ color: '#6b7280' }}>{trip.displayId}</td>
                    <td style={{ fontWeight: 500 }}>{trip.driver}</td>
                    <td>{trip.departed}</td>
                    <td className="text-blue" title={trip.durationString || undefined}>
                      {trip.duration}
                    </td>
                    <td className="text-blue">{trip.totalStops}</td>
                    <td className="text-blue">{trip.passengers}</td>
                    <td className="text-blue">{trip.revenue}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Infinite scroll sentinel & status */}
          {!meta.isLastPage && meta.nextPage && (
            <div ref={loadMoreRef} style={{ padding: '1rem 0', textAlign: 'center' }}>
              {isLoadingMore ? (
                <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>Loading more live trips...</span>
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

      {/* Side Panel Overlay */}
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
