import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { DashboardOutletContext } from '../DashboardLayout/util';
import StopSelectDropdown from './StopSelectDropdown';
import {
  createRoutePricing,
  DEFAULT_BUS_STOPS_META,
  DEFAULT_ROUTES_META,
  deleteRoutePricing,
  fetchBusStopsPage,
  fetchRoutesList,
  mapRoutePricingItem,
  mergeUniqueStops,
  updateRoutePricing,
  type BusStopsMeta,
  type RawBusStop,
  type RouteItem,
  type RoutesListMeta,
  type UpdateRoutePricingPayload,
} from './util';

const ROUTES_PAGE_LIMIT = 10;

export default function RoutesView() {
  const navigate = useNavigate();
  const context = useOutletContext<DashboardOutletContext | undefined>();

  // Routes list state
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [routesMeta, setRoutesMeta] = useState<RoutesListMeta>(DEFAULT_ROUTES_META);
  const [page, setPage] = useState<number>(1);
  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [isLoadingRoutes, setIsLoadingRoutes] = useState<boolean>(true);
  const [routesError, setRoutesError] = useState<string>('');

  // Side panel state (create or edit)
  const [isAddingRoute, setIsAddingRoute] = useState<boolean>(false);
  const [editingRoute, setEditingRoute] = useState<RouteItem | null>(null);
  const [addStep, setAddStep] = useState<1 | 2>(1);

  const [stops, setStops] = useState<RawBusStop[]>([]);
  const [stopsMeta, setStopsMeta] = useState<BusStopsMeta>(DEFAULT_BUS_STOPS_META);
  const [isLoadingStops, setIsLoadingStops] = useState<boolean>(false);
  const [isLoadingMoreStops, setIsLoadingMoreStops] = useState<boolean>(false);
  const [stopsError, setStopsError] = useState<string>('');

  const [departureStopUid, setDepartureStopUid] = useState<string>('');
  const [arrivalStopUid, setArrivalStopUid] = useState<string>('');
  const [farePrice, setFarePrice] = useState<string>('');
  const [isSavingRoute, setIsSavingRoute] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');

  // Delete confirmation modal state
  const [routeToDelete, setRouteToDelete] = useState<RouteItem | null>(null);
  const [isDeletingRoute, setIsDeletingRoute] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string>('');

  const isPanelOpen = isAddingRoute || editingRoute !== null;

  // Debounce search query and reset to page 1
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadRoutes = useCallback(async (targetPage: number, search: string) => {
    setIsLoadingRoutes(true);
    setRoutesError('');
    try {
      const { routes: fetchedRoutes, meta } = await fetchRoutesList({
        page: targetPage,
        limit: ROUTES_PAGE_LIMIT,
        search,
      });
      setRoutes(fetchedRoutes);
      setRoutesMeta(meta);
    } catch (err) {
      setRoutesError(err instanceof Error ? err.message : 'Unable to load routes.');
    } finally {
      setIsLoadingRoutes(false);
    }
  }, []);

  useEffect(() => {
    void loadRoutes(page, debouncedSearch);
  }, [loadRoutes, page, debouncedSearch]);

  const loadFirstStopsPage = useCallback(async () => {
    setIsLoadingStops(true);
    setStopsError('');
    try {
      const { stops: fetchedStops, meta } = await fetchBusStopsPage(1);
      setStops(fetchedStops);
      setStopsMeta(meta);
    } catch (err) {
      setStopsError(err instanceof Error ? err.message : 'Unable to load bus stops.');
    } finally {
      setIsLoadingStops(false);
    }
  }, []);

  const loadNextStopsPage = useCallback(async () => {
    if (isLoadingStops || isLoadingMoreStops || stopsMeta.isLastPage || !stopsMeta.nextPage) {
      return;
    }

    setIsLoadingMoreStops(true);
    try {
      const { stops: fetchedStops, meta } = await fetchBusStopsPage(stopsMeta.nextPage);
      setStops((prev) => mergeUniqueStops(prev, fetchedStops));
      setStopsMeta(meta);
    } catch (err) {
      setStopsError(err instanceof Error ? err.message : 'Unable to load more bus stops.');
    } finally {
      setIsLoadingMoreStops(false);
    }
  }, [isLoadingStops, isLoadingMoreStops, stopsMeta.isLastPage, stopsMeta.nextPage]);

  useEffect(() => {
    if (isPanelOpen) {
      void loadFirstStopsPage();
    }
  }, [isPanelOpen, loadFirstStopsPage]);

  // Ensure the editing route's current stops are always present in dropdown options
  const dropdownStops = useMemo<RawBusStop[]>(() => {
    if (!editingRoute) return stops;
    const pinned: RawBusStop[] = [];
    if (editingRoute.startLocationUid) {
      pinned.push({
        uid: editingRoute.startLocationUid,
        name: editingRoute.departure,
        location: editingRoute.startCoordinate ?? [0, 0],
      });
    }
    if (editingRoute.stopLocationUid) {
      pinned.push({
        uid: editingRoute.stopLocationUid,
        name: editingRoute.arrival,
        location: editingRoute.stopCoordinate ?? [0, 0],
      });
    }
    return mergeUniqueStops(stops, pinned);
  }, [stops, editingRoute]);

  const handleOpenAddRoute = () => {
    setEditingRoute(null);
    setIsAddingRoute(true);
    setAddStep(1);
    setDepartureStopUid('');
    setArrivalStopUid('');
    setFarePrice('');
    setSaveError('');
  };

  const handleOpenEditRoute = (route: RouteItem) => {
    setIsAddingRoute(false);
    setEditingRoute(route);
    setDepartureStopUid(route.startLocationUid);
    setArrivalStopUid(route.stopLocationUid);
    setFarePrice(String(route.price));
    setSaveError('');
  };

  const handleClosePanel = () => {
    setIsAddingRoute(false);
    setEditingRoute(null);
    setAddStep(1);
    setDepartureStopUid('');
    setArrivalStopUid('');
    setFarePrice('');
    setSaveError('');
  };

  const departureStop = dropdownStops.find((s) => s.uid === departureStopUid) || null;
  const arrivalStop = dropdownStops.find((s) => s.uid === arrivalStopUid) || null;

  const handleSaveNewRoute = async () => {
    setSaveError('');

    const parsedPrice = Number(farePrice);
    if (!farePrice.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setSaveError('Please enter a valid fare amount (0 or higher).');
      return;
    }

    setIsSavingRoute(true);
    try {
      await createRoutePricing({
        price: parsedPrice,
        startLocationUid: departureStopUid,
        stopLocationUid: arrivalStopUid,
      });

      handleClosePanel();
      setPage(1);
      await loadRoutes(1, debouncedSearch);
      void context?.refreshChecks();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to create route.');
    } finally {
      setIsSavingRoute(false);
    }
  };

  const handleUpdateRoute = async () => {
    if (!editingRoute) return;
    setSaveError('');

    const parsedPrice = Number(farePrice);
    if (!farePrice.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setSaveError('Please enter a valid fare amount (0 or higher).');
      return;
    }

    if (!departureStopUid || !arrivalStopUid) {
      setSaveError('Please select both departure and arrival stops.');
      return;
    }

    const payload: UpdateRoutePricingPayload = { uid: editingRoute.uid };
    if (parsedPrice !== editingRoute.price) {
      payload.price = parsedPrice;
    }
    if (departureStopUid !== editingRoute.startLocationUid) {
      payload.startLocationUid = departureStopUid;
    }
    if (arrivalStopUid !== editingRoute.stopLocationUid) {
      payload.stopLocationUid = arrivalStopUid;
    }

    if (
      payload.price === undefined &&
      payload.startLocationUid === undefined &&
      payload.stopLocationUid === undefined
    ) {
      setSaveError('Make at least one change before saving.');
      return;
    }

    setIsSavingRoute(true);
    try {
      const response = await updateRoutePricing(payload);
      if (response?.data) {
        const updated = mapRoutePricingItem(response.data);
        setRoutes((prev) =>
          prev.map((item) => (item.uid === updated.uid ? updated : item))
        );
      } else {
        await loadRoutes(page, debouncedSearch);
      }
      handleClosePanel();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to update route.');
    } finally {
      setIsSavingRoute(false);
    }
  };

  const handleConfirmDeleteRoute = async () => {
    if (!routeToDelete) return;
    setDeleteError('');
    setIsDeletingRoute(true);
    try {
      await deleteRoutePricing(routeToDelete.uid);
      const nextPage = routes.length === 1 && page > 1 ? page - 1 : page;
      setRouteToDelete(null);
      setPage(nextPage);
      await loadRoutes(nextPage, debouncedSearch);
      void context?.refreshChecks();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete route.');
    } finally {
      setIsDeletingRoute(false);
    }
  };

  const hasMoreStops = !stopsMeta.isLastPage && Boolean(stopsMeta.nextPage);
  const canProceedToStep2 = Boolean(departureStopUid && arrivalStopUid);

  if (isPanelOpen) {
    return (
      <div style={{ display: 'flex', height: '100%', width: '100%', position: 'relative' }}>
        {/* Left Side Panel */}
        <div
          style={{
            width: '400px',
            backgroundColor: 'white',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 10,
            borderRight: '1px solid #e5e7eb',
            boxShadow: '2px 0 8px rgba(0,0,0,0.05)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid #e5e7eb' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0, color: '#111827' }}>
              {editingRoute ? 'Edit route' : 'New route'}
            </h2>
            <button
              onClick={handleClosePanel}
              disabled={isSavingRoute}
              style={{ background: 'none', border: 'none', cursor: isSavingRoute ? 'not-allowed' : 'pointer', color: '#6b7280' }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '20px', height: '20px' }}>
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div style={{ padding: '1.5rem', flex: 1, overflowY: 'auto' }}>
            {editingRoute ? (
              <>
                <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: 500, marginBottom: '0.25rem' }}>
                  Route {editingRoute.displayId}
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: '0 0 1.75rem 0', color: '#111827' }}>
                  Update Route Details
                </h3>

                <StopSelectDropdown
                  id="edit-departure-stop"
                  label="Departure stop"
                  placeholder="Select departure stop"
                  stops={dropdownStops}
                  selectedUid={departureStopUid}
                  disabledUid={arrivalStopUid}
                  onSelect={(stop) => {
                    setDepartureStopUid(stop.uid);
                    if (saveError) setSaveError('');
                  }}
                  isLoading={isLoadingStops}
                  isLoadingMore={isLoadingMoreStops}
                  hasMore={hasMoreStops}
                  error={stopsError}
                  onLoadMore={() => void loadNextStopsPage()}
                  onRetry={() => void loadFirstStopsPage()}
                />

                <StopSelectDropdown
                  id="edit-arrival-stop"
                  label="Arrival stop"
                  placeholder="Select arrival stop"
                  stops={dropdownStops}
                  selectedUid={arrivalStopUid}
                  disabledUid={departureStopUid}
                  onSelect={(stop) => {
                    setArrivalStopUid(stop.uid);
                    if (saveError) setSaveError('');
                  }}
                  isLoading={isLoadingStops}
                  isLoadingMore={isLoadingMoreStops}
                  hasMore={hasMoreStops}
                  error={stopsError}
                  onLoadMore={() => void loadNextStopsPage()}
                  onRetry={() => void loadFirstStopsPage()}
                />

                <div className="input-group" style={{ marginBottom: '1.5rem' }}>
                  <label htmlFor="edit-route-fare" className="stop-dropdown-label">
                    Fare (₦)
                  </label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <span
                      style={{
                        position: 'absolute',
                        left: '0.85rem',
                        color: '#6b7280',
                        fontSize: '0.9rem',
                        fontWeight: 500,
                        pointerEvents: 'none',
                      }}
                    >
                      ₦
                    </span>
                    <input
                      id="edit-route-fare"
                      type="number"
                      min={0}
                      step="any"
                      placeholder="Enter fare amount"
                      value={farePrice}
                      onChange={(e) => {
                        setFarePrice(e.target.value);
                        if (saveError) setSaveError('');
                      }}
                      disabled={isSavingRoute}
                      style={{ paddingLeft: '2rem' }}
                    />
                  </div>
                </div>

                {saveError && (
                  <p className="form-error" style={{ marginTop: '-0.5rem' }}>
                    {saveError}
                  </p>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={handleClosePanel}
                    disabled={isSavingRoute}
                    style={{ color: '#4b5563', cursor: isSavingRoute ? 'not-allowed' : 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => void handleUpdateRoute()}
                    disabled={isSavingRoute}
                  >
                    {isSavingRoute ? 'Saving...' : 'Save changes'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: '0.75rem', color: '#9ca3af', fontWeight: 500, marginBottom: '0.25rem' }}>
                  Step {addStep} of 2
                </div>

                {addStep === 1 ? (
                  <>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: '0 0 2rem 0', color: '#111827' }}>
                      Select Stops
                    </h3>

                    <StopSelectDropdown
                      id="departure-stop"
                      label="Departure stop"
                      placeholder="Select departure stop"
                      stops={dropdownStops}
                      selectedUid={departureStopUid}
                      disabledUid={arrivalStopUid}
                      onSelect={(stop) => setDepartureStopUid(stop.uid)}
                      isLoading={isLoadingStops}
                      isLoadingMore={isLoadingMoreStops}
                      hasMore={hasMoreStops}
                      error={stopsError}
                      onLoadMore={() => void loadNextStopsPage()}
                      onRetry={() => void loadFirstStopsPage()}
                    />

                    <StopSelectDropdown
                      id="arrival-stop"
                      label="Arrival stop"
                      placeholder="Select arrival stop"
                      stops={dropdownStops}
                      selectedUid={arrivalStopUid}
                      disabledUid={departureStopUid}
                      onSelect={(stop) => setArrivalStopUid(stop.uid)}
                      isLoading={isLoadingStops}
                      isLoadingMore={isLoadingMoreStops}
                      hasMore={hasMoreStops}
                      error={stopsError}
                      onLoadMore={() => void loadNextStopsPage()}
                      onRetry={() => void loadFirstStopsPage()}
                    />

                    <button
                      type="button"
                      onClick={() => navigate('/dashboard/bus-stops')}
                      style={{
                        background: 'none',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        color: 'var(--primary-blue)',
                        fontSize: '0.9rem',
                        fontWeight: 500,
                        padding: 0,
                        cursor: 'pointer',
                        marginBottom: '2rem',
                      }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                        <line x1="12" y1="5" x2="12" y2="19"></line>
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                      </svg>
                      Add a new bus stop
                    </button>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={handleClosePanel}
                        style={{ color: '#4b5563', cursor: 'pointer' }}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={!canProceedToStep2}
                        onClick={() => {
                          setSaveError('');
                          setAddStep(2);
                        }}
                      >
                        Next
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 600, margin: '0 0 1.5rem 0', color: '#111827' }}>
                      Set Route Fare
                    </h3>

                    <div
                      style={{
                        backgroundColor: '#f9fafb',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        padding: '0.85rem 1rem',
                        marginBottom: '1.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        fontSize: '0.875rem',
                        color: '#111827',
                        fontWeight: 500,
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {departureStop?.name}
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#6b7280"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{ width: '16px', height: '16px', flexShrink: 0 }}
                      >
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                        <polyline points="12 5 19 12 12 19"></polyline>
                      </svg>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {arrivalStop?.name}
                      </span>
                    </div>

                    <div className="input-group" style={{ marginBottom: '1.5rem' }}>
                      <label htmlFor="route-fare" className="stop-dropdown-label">
                        Fare (₦)
                      </label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <span
                          style={{
                            position: 'absolute',
                            left: '0.85rem',
                            color: '#6b7280',
                            fontSize: '0.9rem',
                            fontWeight: 500,
                            pointerEvents: 'none',
                          }}
                        >
                          ₦
                        </span>
                        <input
                          id="route-fare"
                          type="number"
                          min={0}
                          step="any"
                          placeholder="Enter fare amount"
                          value={farePrice}
                          onChange={(e) => {
                            setFarePrice(e.target.value);
                            if (saveError) setSaveError('');
                          }}
                          disabled={isSavingRoute}
                          style={{ paddingLeft: '2rem' }}
                        />
                      </div>
                    </div>

                    {saveError && (
                      <p className="form-error" style={{ marginTop: '-0.5rem' }}>
                        {saveError}
                      </p>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => {
                          setSaveError('');
                          setAddStep(1);
                        }}
                        disabled={isSavingRoute}
                        style={{ color: '#4b5563', cursor: isSavingRoute ? 'not-allowed' : 'pointer' }}
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => void handleSaveNewRoute()}
                        disabled={isSavingRoute}
                      >
                        {isSavingRoute ? 'Saving...' : 'Save route'}
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Map Area */}
        <div
          style={{
            flex: 1,
            position: 'relative',
            backgroundColor: '#e5e5f7',
            backgroundImage: 'url("https://www.transparenttextures.com/patterns/cartographer.png")',
            backgroundSize: '400px',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0.5,
              backgroundImage:
                'linear-gradient(45deg, #f3f4f6 25%, transparent 25%, transparent 75%, #f3f4f6 75%, #f3f4f6), linear-gradient(45deg, #f3f4f6 25%, transparent 25%, transparent 75%, #f3f4f6 75%, #f3f4f6)',
              backgroundSize: '20px 20px',
              backgroundPosition: '0 0, 10px 10px',
            }}
          ></div>

          <div style={{ position: 'absolute', bottom: '2rem', right: '2rem', display: 'flex', flexDirection: 'column', backgroundColor: 'white', borderRadius: '4px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <button style={{ width: '30px', height: '30px', border: 'none', background: 'none', borderBottom: '1px solid #e5e7eb', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" style={{ width: '16px', height: '16px' }}>
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
            <button style={{ width: '30px', height: '30px', border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" style={{ width: '16px', height: '16px' }}>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column', backgroundColor: 'white' }}>
      {/* Header */}
      <div className="dashboard-header" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <h1 className="dashboard-title" style={{ margin: 0 }}>
            Routes
          </h1>
          {routesMeta.totalCount > 0 && (
            <span className="count-badge" style={{ backgroundColor: '#f3f4f6', color: '#4b5563' }}>
              {routesMeta.totalCount}
            </span>
          )}
        </div>
        <button className="btn-primary" onClick={handleOpenAddRoute} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          New route
        </button>
      </div>

      {/* Search Toolbar */}
      <div style={{ padding: '1rem 2rem', borderBottom: '1px solid #f3f4f6' }}>
        <div className="input-group" style={{ margin: 0, maxWidth: '400px' }}>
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
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              style={{ paddingLeft: '36px', border: 'none', fontSize: '0.95rem' }}
            />
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoadingRoutes ? (
        <div className="empty-state">
          <p className="empty-subtitle" style={{ marginBottom: 0 }}>
            Loading routes...
          </p>
        </div>
      ) : routesError ? (
        <div className="empty-state">
          <p className="form-error" style={{ marginTop: 0 }}>
            {routesError}
          </p>
          <button className="btn-primary" onClick={() => void loadRoutes(page, debouncedSearch)}>
            Retry
          </button>
        </div>
      ) : routes.length === 0 ? (
        <div className="empty-state">
          <h2 className="empty-title">
            {debouncedSearch ? `No routes match "${debouncedSearch}"` : 'No routes yet'}
          </h2>
          <p className="empty-subtitle">
            {debouncedSearch
              ? 'Try searching for a different bus stop name.'
              : 'Create your first route to set fares between bus stops.'}
          </p>
          {!debouncedSearch && (
            <button
              className="btn-primary"
              onClick={handleOpenAddRoute}
              style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              New route
            </button>
          )}
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <table className="trips-table">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>#</th>
                <th>Departure Stop</th>
                <th style={{ width: '40px' }}></th>
                <th>Arrival Stop</th>
                <th>Distance</th>
                <th>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <span style={{ fontWeight: 'normal' }}>₦</span> Fare
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '12px', height: '12px' }}>
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="16" x2="12" y2="12"></line>
                      <line x1="12" y1="8" x2="12.01" y2="8"></line>
                    </svg>
                  </span>
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((route, index) => (
                <tr key={route.uid} className="trip-row-hover">
                  <td style={{ color: '#6b7280' }}>
                    {(routesMeta.currentPage - 1) * ROUTES_PAGE_LIMIT + index + 1}
                  </td>
                  <td style={{ fontWeight: 500, color: '#111827' }}>{route.departure}</td>
                  <td>
                    <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px' }}>
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </td>
                  <td style={{ fontWeight: 500, color: '#111827' }}>{route.arrival}</td>
                  <td>{route.distance}</td>
                  <td style={{ fontWeight: 500, color: '#111827' }}>{route.fare}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.75rem' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenEditRoute(route)}
                        aria-label={`Edit route ${route.departure} to ${route.arrival}`}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '14px', height: '14px' }}>
                          <path d="M12 20h9"></path>
                          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError('');
                          setRouteToDelete(route);
                        }}
                        aria-label={`Delete route ${route.departure} to ${route.arrival}`}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '14px', height: '14px' }}>
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="table-pagination">
            <span>
              Page {routesMeta.currentPage} of {Math.max(routesMeta.pageCount, 1)} ({routesMeta.totalCount}{' '}
              {routesMeta.totalCount === 1 ? 'route' : 'routes'})
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                className="pagination-btn"
                disabled={routesMeta.isFirstPage}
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
                disabled={routesMeta.isFirstPage || !routesMeta.previousPage}
                onClick={() => routesMeta.previousPage && setPage(routesMeta.previousPage)}
                aria-label="Previous page"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
              </button>
              <button
                type="button"
                className="pagination-btn"
                disabled={routesMeta.isLastPage || !routesMeta.nextPage}
                onClick={() => routesMeta.nextPage && setPage(routesMeta.nextPage)}
                aria-label="Next page"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
              <button
                type="button"
                className="pagination-btn"
                disabled={routesMeta.isLastPage}
                onClick={() => setPage(routesMeta.pageCount)}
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

      {/* Delete Route Confirmation Modal */}
      {routeToDelete && (
        <div
          className="modal-overlay"
          onClick={() => {
            if (!isDeletingRoute) setRouteToDelete(null);
          }}
        >
          <div
            className="modal-container"
            style={{ maxWidth: '440px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header" style={{ position: 'relative' }}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setRouteToDelete(null)}
                disabled={isDeletingRoute}
                style={{ position: 'absolute', top: '1.25rem', right: '1.5rem', padding: '0.25rem' }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '20px', height: '20px' }}>
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
              <h2 className="modal-title" style={{ fontSize: '1.2rem' }}>Delete route</h2>
              <p className="modal-subtitle" style={{ fontSize: '0.875rem' }}>
                Are you sure you want to delete the route from{' '}
                <strong style={{ color: '#111827' }}>{routeToDelete.departure}</strong> to{' '}
                <strong style={{ color: '#111827' }}>{routeToDelete.arrival}</strong> ({routeToDelete.fare})?
              </p>
            </div>

            {deleteError && (
              <div style={{ padding: '0 2rem' }}>
                <p className="form-error" style={{ margin: 0 }}>{deleteError}</p>
              </div>
            )}

            <div className="modal-footer" style={{ gap: '0.75rem' }}>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setRouteToDelete(null)}
                disabled={isDeletingRoute}
                style={{ color: '#4b5563', cursor: isDeletingRoute ? 'not-allowed' : 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => void handleConfirmDeleteRoute()}
                disabled={isDeletingRoute}
                style={{
                  backgroundColor: isDeletingRoute ? '#fca5a5' : '#ef4444',
                }}
              >
                {isDeletingRoute ? 'Deleting...' : 'Delete route'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
