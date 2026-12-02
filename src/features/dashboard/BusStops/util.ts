import { apiRequest } from '../../../utils/api';

export interface RawBusStop {
  uid: string;
  name: string;
  location: [number, number];
  address?: string;
}

export interface BusStop {
  uid: string;
  name: string;
  address: string;
  location: [number, number];
  lat: string;
  lng: string;
  x: string;
  y: string;
}

export interface BusStopsMeta {
  isFirstPage: boolean;
  isLastPage: boolean;
  currentPage: number;
  previousPage: number | null;
  nextPage: number | null;
  pageCount: number;
  totalCount: number;
}

export interface BusStopsListResponse {
  msg: string;
  data: {
    stops: RawBusStop[];
    meta: BusStopsMeta;
  };
}

export interface CreateBusStopPayload {
  location: [number, number];
  name: string;
}

export interface CreateBusStopResponse {
  status?: string;
  msg?: string;
  message?: string;
  data?: RawBusStop;
}

export const DEFAULT_BUS_STOPS_META: BusStopsMeta = {
  isFirstPage: true,
  isLastPage: true,
  currentPage: 1,
  previousPage: null,
  nextPage: null,
  pageCount: 1,
  totalCount: 0,
};

export function mergeUniqueStops(existing: RawBusStop[], incoming: RawBusStop[]): RawBusStop[] {
  const seen = new Set(existing.map((stop) => stop.uid));
  const merged = [...existing];
  for (const stop of incoming) {
    if (!seen.has(stop.uid)) {
      seen.add(stop.uid);
      merged.push(stop);
    }
  }
  return merged;
}

export function projectBusStops(rawStops: RawBusStop[]): BusStop[] {
  if (rawStops.length === 0) return [];

  const coordsList = rawStops.map((stop) => {
    const a = Number(stop.location?.[0] ?? 0);
    const b = Number(stop.location?.[1] ?? 0);
    return [Number.isNaN(a) ? 0 : a, Number.isNaN(b) ? 0 : b] as [number, number];
  });

  const firstVals = coordsList.map((c) => c[0]);
  const secondVals = coordsList.map((c) => c[1]);
  const minFirst = Math.min(...firstVals);
  const maxFirst = Math.max(...firstVals);
  const minSecond = Math.min(...secondVals);
  const maxSecond = Math.max(...secondVals);

  return rawStops.map((stop, idx) => {
    const [coordA, coordB] = coordsList[idx];

    const xPct =
      maxFirst !== minFirst
        ? 20 + ((coordA - minFirst) / (maxFirst - minFirst)) * 60
        : 25 + ((idx * 19) % 55);
    const yPct =
      maxSecond !== minSecond
        ? 80 - ((coordB - minSecond) / (maxSecond - minSecond)) * 60
        : 30 + ((idx * 23) % 45);

    return {
      uid: stop.uid,
      name: stop.name?.trim() || 'Unnamed Bus Stop',
      address: stop.address?.trim() || `${coordA.toFixed(5)}, ${coordB.toFixed(5)}`,
      location: [coordA, coordB],
      lat: coordA.toFixed(5),
      lng: coordB.toFixed(5),
      x: `${xPct}%`,
      y: `${yPct}%`,
    };
  });
}

export function parseLocationInput(input: string): [number, number] | null {
  const matches = input.match(/-?\d+(\.\d+)?/g);
  if (!matches || matches.length < 2) return null;
  const first = Number(matches[0]);
  const second = Number(matches[1]);
  if (Number.isNaN(first) || Number.isNaN(second)) return null;
  return [first, second];
}

export async function fetchBusStopsPage(
  page = 1
): Promise<{ stops: RawBusStop[]; meta: BusStopsMeta }> {
  const query = page > 1 ? `?page=${page}` : '';
  const response = await apiRequest<BusStopsListResponse>(
    `/api/organization/stops/manage/list${query}`,
    { method: 'GET' }
  );

  return {
    stops: Array.isArray(response?.data?.stops) ? response.data.stops : [],
    meta: response?.data?.meta ?? DEFAULT_BUS_STOPS_META,
  };
}

export async function createBusStop(
  name: string,
  location: [number, number]
): Promise<CreateBusStopResponse> {
  const payload: CreateBusStopPayload = {
    location,
    name: name.trim(),
  };

  return apiRequest<CreateBusStopResponse>('/api/organization/stops/manage/create', {
    method: 'POST',
    body: payload,
  });
}
