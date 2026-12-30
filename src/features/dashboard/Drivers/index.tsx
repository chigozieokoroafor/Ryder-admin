import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { DashboardOutletContext } from '../DashboardLayout/util';
import AddDriverModal from './AddDriverModal';
import DriverActionsMenu from './DriverActionsMenu';
import {
  createOrganizationDriver,
  DEFAULT_RIDER_META,
  DRIVER_ACTION_PAYLOAD_MAP,
  fetchRidersList,
  formatDriverJoinedDate,
  getDriverStatusClass,
  reviewDriverProfile,
  type AddDriverFormValues,
  type DriverActionType,
  type Rider,
  type RiderListMeta,
} from './util';

export default function DriversEmptyState() {
  const context = useOutletContext<DashboardOutletContext | undefined>();
  const canAddDrivers = Boolean(
    context?.checks?.busStops && context?.checks?.routesPricing
  );

  const [riders, setRiders] = useState<Rider[]>([]);
  const [meta, setMeta] = useState<RiderListMeta>(DEFAULT_RIDER_META);
  const [page, setPage] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [actionDriverUid, setActionDriverUid] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string>('');

  const loadRiders = useCallback(async (targetPage: number) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchRidersList(targetPage);
      setRiders(data.riders);
      setMeta(data.meta);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load drivers.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRiders(page);
  }, [loadRiders, page]);

  const handleAddDriver = async (values: AddDriverFormValues) => {
    await createOrganizationDriver(values);
    setPage(1);
    await loadRiders(1);
    void context?.refreshChecks();
  };

  const handleDriverAction = async (rider: Rider, action: DriverActionType) => {
    setActionError('');
    setActionDriverUid(rider.uid);
    try {
      await reviewDriverProfile(rider.uid, DRIVER_ACTION_PAYLOAD_MAP[action]);
      await loadRiders(page);
      void context?.refreshChecks();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : `Unable to ${action} driver profile.`
      );
    } finally {
      setActionDriverUid(null);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRiders = normalizedQuery
    ? riders.filter(
        (rider) =>
          rider.name.toLowerCase().includes(normalizedQuery) ||
          rider.email.toLowerCase().includes(normalizedQuery) ||
          rider.status.toLowerCase().includes(normalizedQuery) ||
          rider.uid.toLowerCase().includes(normalizedQuery)
      )
    : riders;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%' }}>
      <div className="dashboard-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <h1 className="dashboard-title" style={{ margin: 0 }}>
            Drivers
          </h1>
          {meta.totalCount > 0 && (
            <span className="count-badge" style={{ backgroundColor: '#f3f4f6', color: '#4b5563' }}>
              {meta.totalCount}
            </span>
          )}
        </div>
        <button
          type="button"
          className={canAddDrivers ? 'btn-primary' : 'btn-outline'}
          disabled={!canAddDrivers}
          onClick={() => setIsAddModalOpen(true)}
          style={canAddDrivers ? { display: 'flex', alignItems: 'center', gap: '0.35rem' } : undefined}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={canAddDrivers ? { width: '16px', height: '16px' } : undefined}
          >
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Add driver
        </button>
      </div>

      <div className="dashboard-toolbar">
        <div className="search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="filter-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
        </div>
      </div>

      {actionError && (
        <div
          style={{
            padding: '0.65rem 2rem',
            backgroundColor: '#fef2f2',
            borderBottom: '1px solid #fee2e2',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <span style={{ fontSize: '0.8125rem', color: '#dc2626' }}>{actionError}</span>
          <button
            type="button"
            className="icon-btn red"
            onClick={() => setActionError('')}
            aria-label="Dismiss error"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="empty-state">
          <p className="empty-subtitle" style={{ marginBottom: 0 }}>
            Loading drivers...
          </p>
        </div>
      ) : error ? (
        <div className="empty-state">
          <p className="form-error" style={{ marginTop: 0 }}>
            {error}
          </p>
          <button className="btn-primary" onClick={() => void loadRiders(page)}>
            Retry
          </button>
        </div>
      ) : riders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon-wrapper">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="8.5" cy="7" r="4"></circle>
              <line x1="20" y1="8" x2="20" y2="14"></line>
              <line x1="23" y1="11" x2="17" y2="11"></line>
            </svg>
          </div>

          <h2 className="empty-title">Add your first driver</h2>
          <p className="empty-subtitle">Drivers operate your routes. Add a driver to start tracking performance.</p>

          <div className="btn-wrapper">
            <button
              type="button"
              className={canAddDrivers ? 'btn-primary' : 'btn-disabled-solid'}
              disabled={!canAddDrivers}
              onClick={() => setIsAddModalOpen(true)}
              style={canAddDrivers ? { display: 'flex', alignItems: 'center', gap: '0.35rem' } : undefined}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={canAddDrivers ? { width: '16px', height: '16px' } : undefined}
              >
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Add driver
            </button>

            {!canAddDrivers && (
              <div className="tooltip">You cannot add drivers until stops and routes exist</div>
            )}
          </div>
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <table className="trips-table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Email</th>
                <th>Status</th>
                <th>Trips</th>
                <th>Joined</th>
                <th style={{ width: '64px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRiders.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#6b7280', padding: '2rem' }}>
                    No drivers match "{searchQuery}".
                  </td>
                </tr>
              ) : (
                filteredRiders.map((rider) => (
                  <tr key={rider.uid} className="trip-row-hover">
                    <td style={{ fontWeight: 500, color: '#111827' }}>{rider.name}</td>
                    <td style={{ color: '#4b5563' }}>{rider.email}</td>
                    <td>
                      <span className={getDriverStatusClass(rider.status)}>
                        {rider.status}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{rider.trips}</td>
                    <td style={{ color: '#6b7280' }}>{formatDriverJoinedDate(rider.createdAt)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <DriverActionsMenu
                        rider={rider}
                        isBusy={actionDriverUid === rider.uid}
                        onAction={(target, action) => void handleDriverAction(target, action)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="table-pagination">
            <span>
              Page {meta.currentPage} of {Math.max(meta.pageCount, 1)} ({meta.totalCount}{' '}
              {meta.totalCount === 1 ? 'driver' : 'drivers'})
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                className="pagination-btn"
                disabled={meta.isFirstPage}
                onClick={() => setPage(1)}
                aria-label="First page"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="11 17 6 12 11 7"></polyline>
                  <polyline points="18 17 13 12 18 7"></polyline>
                </svg>
              </button>
              <button
                type="button"
                className="pagination-btn"
                disabled={meta.isFirstPage || !meta.previousPage}
                onClick={() => meta.previousPage && setPage(meta.previousPage)}
                aria-label="Previous page"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
              </button>
              <button
                type="button"
                className="pagination-btn"
                disabled={meta.isLastPage || !meta.nextPage}
                onClick={() => meta.nextPage && setPage(meta.nextPage)}
                aria-label="Next page"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
              <button
                type="button"
                className="pagination-btn"
                disabled={meta.isLastPage}
                onClick={() => setPage(meta.pageCount)}
                aria-label="Last page"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="13 17 18 12 13 7"></polyline>
                  <polyline points="6 17 11 12 6 7"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {isAddModalOpen && (
        <AddDriverModal
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={handleAddDriver}
        />
      )}
    </div>
  );
}
