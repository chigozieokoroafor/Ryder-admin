import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { DashboardOutletContext } from '../DashboardLayout/util';
import {
  createBusStop,
  DEFAULT_BUS_STOPS_META,
  fetchBusStopsPage,
  mergeUniqueStops,
  parseLocationInput,
  projectBusStops,
  type BusStopsMeta,
  type RawBusStop,
} from './util';

interface DraftStopCoords {
  x: string;
  y: string;
  location: [number, number];
}

export default function BusStops() {
  const context = useOutletContext<DashboardOutletContext | undefined>();

  const [rawStops, setRawStops] = useState<RawBusStop[]>([]);
  const [meta, setMeta] = useState<BusStopsMeta>(DEFAULT_BUS_STOPS_META);
  const [activeStop, setActiveStop] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>('');
  const [loadMoreError, setLoadMoreError] = useState<string>('');

  // Add stop state
  const [isAddingStop, setIsAddingStop] = useState<boolean>(false);
  const [newStopName, setNewStopName] = useState<string>('');
  const [newStopLocation, setNewStopLocation] = useState<string>('');
  const [newStopCoords, setNewStopCoords] = useState<DraftStopCoords | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');

  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const busStops = useMemo(() => projectBusStops(rawStops), [rawStops]);

  const loadFirstPage = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    setLoadMoreError('');
    try {
      const { stops, meta: nextMeta } = await fetchBusStopsPage(1);
      setRawStops(stops);
      setMeta(nextMeta);
      setActiveStop((prev) => {
        if (prev && stops.some((s) => s.uid === prev)) return prev;
        return stops.length > 0 ? stops[0].uid : null;
      });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load bus stops.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadNextPage = useCallback(async () => {
    if (isLoading || isLoadingMore || meta.isLastPage || !meta.nextPage) return;

    setIsLoadingMore(true);
    setLoadMoreError('');
    try {
      const { stops, meta: nextMeta } = await fetchBusStopsPage(meta.nextPage);
      setRawStops((prev) => mergeUniqueStops(prev, stops));
      setMeta(nextMeta);
    } catch (err) {
      setLoadMoreError(err instanceof Error ? err.message : 'Unable to load more bus stops.');
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoading, isLoadingMore, meta.isLastPage, meta.nextPage]);

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    const root = listContainerRef.current;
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
  }, [loadNextPage, meta.isLastPage, meta.nextPage, rawStops.length]);

  const handleMapClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!isAddingStop || isSaving) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    // Derive numeric coordinates from clicked position on the map
    const coordA = Number((5.15 + (x / 100) * 0.1).toFixed(5));
    const coordB = Number((6.1 + ((100 - y) / 100) * 0.1).toFixed(5));

    setNewStopCoords({ x: `${x}%`, y: `${y}%`, location: [coordA, coordB] });
    setNewStopLocation(`${coordA}, ${coordB}`);
    if (saveError) setSaveError('');
  };

  const handleSaveStop = async () => {
    setSaveError('');

    if (!newStopName.trim()) {
      setSaveError('Please enter a bus stop name.');
      return;
    }

    const parsedLocation =
      parseLocationInput(newStopLocation) ?? newStopCoords?.location ?? null;

    if (!parsedLocation) {
      setSaveError('Click the map or enter coordinates (e.g. 5.19, 6.1234).');
      return;
    }

    setIsSaving(true);
    try {
      await createBusStop(newStopName, parsedLocation);
      setIsAddingStop(false);
      setNewStopName('');
      setNewStopLocation('');
      setNewStopCoords(null);
      await loadFirstPage();
      void context?.refreshChecks();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save bus stop.');
    } finally {
      setIsSaving(false);
    }
  };

  const startAddingStop = () => {
    setIsAddingStop(true);
    setNewStopName('');
    setNewStopLocation('');
    setNewStopCoords(null);
    setSaveError('');
    setActiveStop(null);
  };

  const totalStopCount = meta.totalCount || busStops.length;

  return (
    <div style={{ height: '100%', width: '100%' }}>
      <div className="bus-stops-layout">
        <div className="bus-stops-sidebar">
          <div className="dashboard-header" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h1 className="dashboard-title" style={{ margin: 0 }}>
                Bus Stops
              </h1>
              {totalStopCount > 0 && (
                <span className="count-badge">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ width: '12px', height: '12px', marginRight: '4px' }}
                  >
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  {totalStopCount}
                </span>
              )}
            </div>
            {busStops.length > 0 ? (
              <button
                className="btn-primary"
                onClick={startAddingStop}
                style={{
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ marginRight: '0.35rem', width: '14px', height: '14px' }}
                >
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                New stop
              </button>
            ) : (
              <button
                className="btn-outline"
                onClick={startAddingStop}
                style={{ color: '#111827', cursor: 'pointer' }}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ color: '#4b5563' }}
                >
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                New stop
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="empty-state">
              <p className="empty-subtitle" style={{ marginBottom: 0 }}>
                Loading bus stops...
              </p>
            </div>
          ) : loadError ? (
            <div className="empty-state">
              <p className="form-error" style={{ marginTop: 0 }}>
                {loadError}
              </p>
              <button className="btn-primary" onClick={() => void loadFirstPage()}>
                Retry
              </button>
            </div>
          ) : busStops.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon-wrapper">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ width: '48px', height: '48px' }}
                >
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
              </div>
              <h2 className="empty-title">Add a bus stop</h2>
              <p className="empty-subtitle">Define all pickup and drop off points</p>
              <button
                className="btn-primary"
                onClick={startAddingStop}
                style={{
                  marginTop: '0.5rem',
                  padding: '0.5rem 1rem',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ marginRight: '0.35rem', width: '16px', height: '16px' }}
                >
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                New stop
              </button>
            </div>
          ) : (
            <div
              ref={listContainerRef}
              className="bus-stops-list"
              style={{ flex: 1, paddingTop: '1rem', paddingBottom: '1rem' }}
            >
              {busStops.map((stop) => (
                <div
                  key={stop.uid}
                  className={`bus-stop-card ${activeStop === stop.uid ? 'active' : ''}`}
                  onClick={() => !isAddingStop && setActiveStop(stop.uid)}
                >
                  <div className="bus-stop-card-header">
                    <h3 className="bus-stop-name">{stop.name}</h3>
                    <div className="bus-stop-actions">
                      <button
                        className="icon-btn blue"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 20h9"></path>
                          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                        </svg>
                      </button>
                      <button
                        className="icon-btn red"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRawStops((prev) => prev.filter((s) => s.uid !== stop.uid));
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </div>
                  <p className="bus-stop-address">{stop.address}</p>
                  <div className="bus-stop-coords">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ width: '12px', height: '12px' }}
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                      <circle cx="12" cy="10" r="3"></circle>
                    </svg>
                    {stop.lat}, {stop.lng}
                  </div>
                </div>
              ))}

              {/* Infinite scroll sentinel & status */}
              {!meta.isLastPage && meta.nextPage && (
                <div ref={loadMoreRef} style={{ padding: '0.75rem 0', textAlign: 'center' }}>
                  {isLoadingMore ? (
                    <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>Loading more stops...</span>
                  ) : loadMoreError ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="form-error" style={{ margin: 0 }}>{loadMoreError}</span>
                      <button className="btn-outline" onClick={() => void loadNextPage()} style={{ color: '#111827', cursor: 'pointer' }}>
                        Retry
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="bus-stops-map" onClick={handleMapClick} style={{ cursor: isAddingStop ? 'crosshair' : 'default' }}>
          {/* Render existing stops */}
          {busStops.map((stop) => (
            <div
              key={`marker-${stop.uid}`}
              className={`map-marker ${activeStop === stop.uid ? 'active' : ''}`}
              style={{ left: stop.x, top: stop.y }}
              onClick={(e) => {
                if (!isAddingStop) {
                  e.stopPropagation();
                  setActiveStop(stop.uid);
                }
              }}
            >
              <div className="marker-dot"></div>
              {activeStop === stop.uid && (
                <div className="marker-tooltip">
                  <div className="marker-tooltip-title">{stop.name}</div>
                  <div className="marker-tooltip-coords">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                      <circle cx="12" cy="10" r="3"></circle>
                    </svg>
                    {stop.lat}, {stop.lng}
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Render new stop marker being added */}
          {isAddingStop && newStopCoords && (
            <div className="map-marker active" style={{ left: newStopCoords.x, top: newStopCoords.y, pointerEvents: 'none', zIndex: 11 }}>
              <div className="marker-dot"></div>
            </div>
          )}

          {/* New Stop Floating Panel */}
          {isAddingStop && (
            <div className="new-stop-panel" onClick={(e) => e.stopPropagation()}>
              <div className="new-stop-header">
                <h3>New stop</h3>
                <button className="icon-btn" onClick={() => setIsAddingStop(false)} disabled={isSaving}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
              <div className="new-stop-body">
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="section-label" style={{ fontSize: '0.85rem' }}>
                    Stop Name
                  </label>
                  <input
                    type="text"
                    className="modal-select"
                    placeholder="Name of bus stop"
                    value={newStopName}
                    onChange={(e) => {
                      setNewStopName(e.target.value);
                      if (saveError) setSaveError('');
                    }}
                    disabled={isSaving}
                  />
                </div>
                <div className="input-group" style={{ marginBottom: 0 }}>
                  <label className="section-label" style={{ fontSize: '0.85rem' }}>
                    Location
                  </label>
                  <input
                    type="text"
                    className="modal-select"
                    placeholder="Click map or enter lat, lng (e.g. 5.19, 6.1234)"
                    value={newStopLocation}
                    onChange={(e) => {
                      setNewStopLocation(e.target.value);
                      if (saveError) setSaveError('');
                    }}
                    disabled={isSaving}
                  />
                </div>
                {saveError && (
                  <p className="form-error" style={{ margin: 0 }}>
                    {saveError}
                  </p>
                )}
              </div>
              <div className="new-stop-footer">
                <button
                  className="btn-outline"
                  onClick={() => setIsAddingStop(false)}
                  disabled={isSaving}
                  style={{ cursor: isSaving ? 'not-allowed' : 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  onClick={() => void handleSaveStop()}
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save new stop'}
                </button>
              </div>
            </div>
          )}

          <div className="map-controls">
            <button className="map-control-btn">+</button>
            <button className="map-control-btn">-</button>
          </div>
        </div>
      </div>
    </div>
  );
}
