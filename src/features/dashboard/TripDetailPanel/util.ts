import { apiRequest } from '../../../utils/api';

export interface TripDetailStop {
  stopLocationUid: string;
  passengerCount: number;
  locationName: string;
  status: number;
}

export interface TripDetailData {
  sessionUid: string;
  duration: number;
  durationString?: string;
  driver?: {
    uid?: string;
    name: string;
  } | null;
  startTime: string;
  endedAt: string | null;
  stopsCount: number;
  passengerCount: number;
  stops: TripDetailStop[];
  revenue?: number | string;
}

export interface TripDetailResponse {
  status: string;
  data: TripDetailData;
  message: string;
}

export async function fetchTripDetail(sessionUid: string): Promise<TripDetailData> {
  const params = new URLSearchParams({ sessionUid });
  const response = await apiRequest<TripDetailResponse>(
    `/api/organization/trips/detail?${params.toString()}`,
    { method: 'GET' }
  );

  return {
    ...response.data,
    stops: Array.isArray(response?.data?.stops) ? response.data.stops : [],
  };
}

export function formatTripClockTime(isoDate?: string | null): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTripDuration(minutes?: number, fallback?: string): string {
  if (fallback && fallback.trim()) return fallback;
  if (typeof minutes !== 'number' || Number.isNaN(minutes)) return '—';
  const rounded = Math.max(0, Math.round(minutes));
  if (rounded < 60) return `${rounded} min`;
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}
