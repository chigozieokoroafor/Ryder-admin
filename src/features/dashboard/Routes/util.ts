import { apiRequest } from '../../../utils/api';

export {
  DEFAULT_BUS_STOPS_META,
  fetchBusStopsPage,
  mergeUniqueStops,
  type BusStopsMeta,
  type RawBusStop,
} from '../BusStops/util';

export interface RouteStopRef {
  name: string;
  uid: string;
  coordinate?: [number, number];
}

export interface RoutePricingApiItem {
  uid: string;
  startLocation: RouteStopRef;
  stopLocation: RouteStopRef;
  price: number;
  updatedAt?: string;
}

export interface RoutesListMeta {
  isFirstPage: boolean;
  isLastPage: boolean;
  currentPage: number;
  previousPage: number | null;
  nextPage: number | null;
  pageCount: number;
  totalCount: number;
}

export interface RoutesListResponse {
  status: string;
  data: {
    data: RoutePricingApiItem[];
    meta: RoutesListMeta;
  };
  message: string;
}

export interface RouteItem {
  uid: string;
  displayId: string;
  startLocationUid: string;
  stopLocationUid: string;
  startCoordinate?: [number, number];
  stopCoordinate?: [number, number];
  departure: string;
  arrival: string;
  distance: string;
  price: number;
  fare: string;
}

export interface CreateRoutePricingPayload {
  price: number;
  startLocationUid: string;
  stopLocationUid: string;
}

export interface CreateRoutePricingResponse {
  status?: string;
  msg?: string;
  message?: string;
  data?: RoutePricingApiItem;
  [key: string]: unknown;
}

export interface UpdateRoutePricingPayload {
  uid: string;
  price?: number;
  startLocationUid?: string;
  stopLocationUid?: string;
}

export interface UpdateRoutePricingResponse {
  status: string;
  data: RoutePricingApiItem;
  message: string;
}

export const DEFAULT_ROUTES_META: RoutesListMeta = {
  isFirstPage: true,
  isLastPage: true,
  currentPage: 1,
  previousPage: null,
  nextPage: null,
  pageCount: 1,
  totalCount: 0,
};

function computeDistanceKm(
  coordA?: [number, number],
  coordB?: [number, number]
): string {
  if (!coordA || !coordB || coordA.length < 2 || coordB.length < 2) return '—';
  const [a1, a2] = coordA;
  const [b1, b2] = coordB;
  if ([a1, a2, b1, b2].some((n) => typeof n !== 'number' || Number.isNaN(n))) {
    return '—';
  }
  if (a1 === b1 && a2 === b2) return '0.0 km';

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b2 - a2);
  const dLon = toRad(b1 - a1);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a2)) * Math.cos(toRad(b2)) * sinLon * sinLon;
  const km = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));

  return `${km.toFixed(1)} km`;
}

export function mapRoutePricingItem(item: RoutePricingApiItem): RouteItem {
  const shortId = item.uid ? `#${item.uid.slice(0, 6).toUpperCase()}` : '#—';
  const price = typeof item.price === 'number' ? item.price : Number(item.price) || 0;

  return {
    uid: item.uid,
    displayId: shortId,
    startLocationUid: item.startLocation?.uid || '',
    stopLocationUid: item.stopLocation?.uid || '',
    startCoordinate: item.startLocation?.coordinate,
    stopCoordinate: item.stopLocation?.coordinate,
    departure: item.startLocation?.name || 'Unknown Stop',
    arrival: item.stopLocation?.name || 'Unknown Stop',
    distance: computeDistanceKm(
      item.startLocation?.coordinate,
      item.stopLocation?.coordinate
    ),
    price,
    fare: `₦ ${price.toLocaleString()}`,
  };
}

export async function fetchRoutesList({
  page = 1,
  limit = 10,
  search = '',
}: {
  page?: number;
  limit?: number;
  search?: string;
} = {}): Promise<{ routes: RouteItem[]; meta: RoutesListMeta }> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    params.set('search', trimmedSearch);
  }

  const response = await apiRequest<RoutesListResponse>(
    `/api/organization/stops/pricing/list?${params.toString()}`,
    { method: 'GET' }
  );

  const rawItems = Array.isArray(response?.data?.data) ? response.data.data : [];

  return {
    routes: rawItems.map(mapRoutePricingItem),
    meta: response?.data?.meta ?? DEFAULT_ROUTES_META,
  };
}

export async function createRoutePricing(
  payload: CreateRoutePricingPayload
): Promise<CreateRoutePricingResponse> {
  return apiRequest<CreateRoutePricingResponse>('/api/organization/stops/pricing/create', {
    method: 'POST',
    body: {
      price: payload.price,
      startLocationUid: payload.startLocationUid,
      stopLocationUid: payload.stopLocationUid,
    },
  });
}

export async function updateRoutePricing(
  payload: UpdateRoutePricingPayload
): Promise<UpdateRoutePricingResponse> {
  const body: UpdateRoutePricingPayload = { uid: payload.uid };
  if (payload.price !== undefined) body.price = payload.price;
  if (payload.startLocationUid !== undefined) body.startLocationUid = payload.startLocationUid;
  if (payload.stopLocationUid !== undefined) body.stopLocationUid = payload.stopLocationUid;

  return apiRequest<UpdateRoutePricingResponse>('/api/organization/stops/pricing/update', {
    method: 'PUT',
    body,
  });
}

export interface DeleteRoutePricingResponse {
  status: string;
  data: Record<string, unknown>;
  message: string;
}

export async function deleteRoutePricing(uid: string): Promise<DeleteRoutePricingResponse> {
  const params = new URLSearchParams({ uid });
  return apiRequest<DeleteRoutePricingResponse>(
    `/api/organization/stops/pricing/delete?${params.toString()}`,
    { method: 'DELETE' }
  );
}
