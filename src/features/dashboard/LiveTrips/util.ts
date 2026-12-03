import { apiRequest } from '../../../utils/api';

export interface ActiveTripDriver {
  name: string;
}

export interface ActiveTripApiItem {
  sessionUid: string;
  duration: number;
  durationString?: string;
  driver?: ActiveTripDriver | null;
  startTime: string;
  endedAt: string | null;
  stopsCount: number;
  passengerCount: number;
  revenue?: number | string;
}

export interface ActiveTripsMeta {
  isFirstPage: boolean;
  isLastPage: boolean;
  currentPage: number;
  previousPage: number | null;
  nextPage: number | null;
  pageCount: number;
  totalCount: number;
}

export interface ActiveTripsResponse {
  status: string;
  data: {
    trips: ActiveTripApiItem[];
    meta: ActiveTripsMeta;
  };
  message: string;
}

export interface LiveTrip {
  sessionUid: string;
  displayId: string;
  driver: string;
  departed: string;
  duration: string;
  durationString: string;
  totalStops: number;
  passengers: number;
  revenue: string;
  startTime: string;
}

export const DEFAULT_ACTIVE_TRIPS_META: ActiveTripsMeta = {
  isFirstPage: true,
  isLastPage: true,
  currentPage: 1,
  previousPage: null,
  nextPage: null,
  pageCount: 1,
  totalCount: 0,
};

function formatDepartureTime(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDurationMinutes(minutes: number, fallback?: string): string {
  if (typeof minutes !== 'number' || Number.isNaN(minutes)) {
    return fallback || '—';
  }
  const rounded = Math.max(0, Math.round(minutes));
  if (rounded < 60) return `${rounded}m`;
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

function formatRevenue(revenue?: number | string): string {
  if (typeof revenue === 'number' && !Number.isNaN(revenue)) {
    return `₦${revenue.toLocaleString()}`;
  }
  if (typeof revenue === 'string' && revenue.trim()) {
    return revenue;
  }
  return '—';
}

export function mapActiveTripItem(item: ActiveTripApiItem): LiveTrip {
  const shortId = item.sessionUid
    ? `#${item.sessionUid.slice(0, 6).toUpperCase()}`
    : '#—';

  return {
    sessionUid: item.sessionUid,
    displayId: shortId,
    driver: item.driver?.name || 'Unknown Driver',
    departed: formatDepartureTime(item.startTime),
    duration: formatDurationMinutes(item.duration, item.durationString),
    durationString: item.durationString || '',
    totalStops: typeof item.stopsCount === 'number' ? item.stopsCount : 0,
    passengers: typeof item.passengerCount === 'number' ? item.passengerCount : 0,
    revenue: formatRevenue(item.revenue),
    startTime: item.startTime,
  };
}

export async function fetchActiveTrips({
  page = 1,
  limit = 10,
}: {
  page?: number;
  limit?: number;
} = {}): Promise<{ trips: LiveTrip[]; meta: ActiveTripsMeta }> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const response = await apiRequest<ActiveTripsResponse>(
    `/api/organization/trips/active?${params.toString()}`,
    { method: 'GET' }
  );

  const rawTrips = Array.isArray(response?.data?.trips) ? response.data.trips : [];

  return {
    trips: rawTrips.map(mapActiveTripItem),
    meta: response?.data?.meta ?? DEFAULT_ACTIVE_TRIPS_META,
  };
}

export function mergeUniqueTrips(existing: LiveTrip[], incoming: LiveTrip[]): LiveTrip[] {
  const seen = new Set(existing.map((trip) => trip.sessionUid));
  const merged = [...existing];
  for (const trip of incoming) {
    if (!seen.has(trip.sessionUid)) {
      seen.add(trip.sessionUid);
      merged.push(trip);
    }
  }
  return merged;
}
