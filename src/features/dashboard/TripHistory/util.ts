import { apiRequest } from '../../../utils/api';

export interface EndedTripDriver {
  uid?: string;
  name: string;
}

export interface EndedTripApiItem {
  sessionUid: string;
  duration: number;
  durationString?: string;
  driver?: EndedTripDriver | null;
  startTime: string;
  endedAt: string | null;
  stopsCount: number;
  passengerCount: number;
  revenue?: number | string;
}

export interface EndedTripsMeta {
  isFirstPage: boolean;
  isLastPage: boolean;
  currentPage: number;
  previousPage: number | null;
  nextPage: number | null;
  pageCount: number;
  totalCount: number;
}

export interface EndedTripsResponse {
  status: string;
  data: {
    trips: EndedTripApiItem[];
    meta: EndedTripsMeta;
  };
  message: string;
}

export interface HistoryTrip {
  sessionUid: string;
  displayId: string;
  date: string;
  driver: string;
  duration: string;
  durationString: string;
  totalStops: number;
  passengers: number;
  revenueAmount: number | null;
  revenue: string;
}

export const DEFAULT_ENDED_TRIPS_META: EndedTripsMeta = {
  isFirstPage: true,
  isLastPage: true,
  currentPage: 1,
  previousPage: null,
  nextPage: null,
  pageCount: 1,
  totalCount: 0,
};

function formatTripDate(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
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

export function mapEndedTripItem(item: EndedTripApiItem): HistoryTrip {
  const shortId = item.sessionUid
    ? `#${item.sessionUid.slice(0, 6).toUpperCase()}`
    : '#—';

  const numericRevenue =
    typeof item.revenue === 'number' && !Number.isNaN(item.revenue)
      ? item.revenue
      : null;

  const formattedRevenue =
    numericRevenue !== null
      ? `₦${numericRevenue.toLocaleString()}`
      : typeof item.revenue === 'string' && item.revenue.trim()
        ? item.revenue
        : '—';

  return {
    sessionUid: item.sessionUid,
    displayId: shortId,
    date: formatTripDate(item.endedAt || item.startTime),
    driver: item.driver?.name || 'Unknown Driver',
    duration: formatDurationMinutes(item.duration, item.durationString),
    durationString: item.durationString || '',
    totalStops: typeof item.stopsCount === 'number' ? item.stopsCount : 0,
    passengers: typeof item.passengerCount === 'number' ? item.passengerCount : 0,
    revenueAmount: numericRevenue,
    revenue: formattedRevenue,
  };
}

export function mergeUniqueEndedTrips(
  existing: HistoryTrip[],
  incoming: HistoryTrip[]
): HistoryTrip[] {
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

export async function fetchEndedTrips({
  page = 1,
  limit = 10,
}: {
  page?: number;
  limit?: number;
} = {}): Promise<{ trips: HistoryTrip[]; meta: EndedTripsMeta }> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const response = await apiRequest<EndedTripsResponse>(
    `/api/organization/trips/ended?${params.toString()}`,
    { method: 'GET' }
  );

  const rawTrips = Array.isArray(response?.data?.trips) ? response.data.trips : [];

  return {
    trips: rawTrips.map(mapEndedTripItem),
    meta: response?.data?.meta ?? DEFAULT_ENDED_TRIPS_META,
  };
}

export interface EndedTripsCountResponse {
  status: string;
  data: {
    totalEndedTrips: number;
  };
  message: string;
}

export async function fetchEndedTripsCount(): Promise<number> {
  const response = await apiRequest<EndedTripsCountResponse>(
    '/api/organization/trips/metrics/ended-count',
    { method: 'GET' }
  );

  const count = response?.data?.totalEndedTrips;
  return typeof count === 'number' && !Number.isNaN(count) ? count : 0;
}

export interface TotalAccruedMetricsData {
  totalAmountAccrued: number;
  grossTripRevenue: number;
  walletBalance: number;
  currency: string;
}

export interface TotalAccruedMetricsResponse {
  status: string;
  data: TotalAccruedMetricsData;
  message: string;
}

export async function fetchTotalAmountAccrued(): Promise<TotalAccruedMetricsData> {
  const response = await apiRequest<TotalAccruedMetricsResponse>(
    '/api/organization/trips/metrics/total-accrued',
    { method: 'GET' }
  );

  return {
    totalAmountAccrued: Number(response?.data?.totalAmountAccrued) || 0,
    grossTripRevenue: Number(response?.data?.grossTripRevenue) || 0,
    walletBalance: Number(response?.data?.walletBalance) || 0,
    currency: response?.data?.currency || 'NGN',
  };
}
