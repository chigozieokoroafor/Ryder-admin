import { apiRequest } from '../../../utils/api';

export interface Rider {
  uid: string;
  name: string;
  email: string;
  status: string;
  createdAt: string;
  trips: number;
}

export interface RiderListMeta {
  isFirstPage: boolean;
  isLastPage: boolean;
  currentPage: number;
  previousPage: number | null;
  nextPage: number | null;
  pageCount: number;
  totalCount: number;
}

export interface RiderListData {
  riders: Rider[];
  meta: RiderListMeta;
}

export interface RiderListResponse {
  status: string;
  data: RiderListData;
  message: string;
}

export const DEFAULT_RIDER_META: RiderListMeta = {
  isFirstPage: true,
  isLastPage: true,
  currentPage: 1,
  previousPage: null,
  nextPage: null,
  pageCount: 1,
  totalCount: 0,
};

export async function fetchRidersList(page = 1): Promise<RiderListData> {
  const query = page > 1 ? `?page=${page}` : '';
  const response = await apiRequest<RiderListResponse>(`/api/organization/rider/list${query}`, {
    method: 'GET',
  });

  return {
    riders: Array.isArray(response?.data?.riders) ? response.data.riders : [],
    meta: response?.data?.meta ?? DEFAULT_RIDER_META,
  };
}

export function formatDriverJoinedDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
}

export function getDriverStatusClass(status: string): string {
  const normalized = (status || '').toLowerCase();
  if (
    normalized.includes('active') ||
    normalized.includes('verified') ||
    normalized.includes('approved')
  ) {
    return 'driver-status-badge status-active';
  }
  if (normalized.includes('pending')) {
    return 'driver-status-badge status-pending';
  }
  if (
    normalized.includes('suspend') ||
    normalized.includes('inactive') ||
    normalized.includes('reject') ||
    normalized.includes('banned')
  ) {
    return 'driver-status-badge status-inactive';
  }
  return 'driver-status-badge status-default';
}

export interface AddDriverFormValues {
  firstName: string;
  lastName: string;
  email: string;
}

export interface CreatedDriverData {
  uid: string;
  name: string;
  email: string;
  userType: string;
  status: string;
  driverCode: string;
  createdAt: string;
}

export interface CreateDriverResponse {
  status: string;
  data: CreatedDriverData;
  message: string;
}

export async function createOrganizationDriver(
  values: AddDriverFormValues
): Promise<CreateDriverResponse> {
  return apiRequest<CreateDriverResponse>('/api/organization/rider/create', {
    method: 'POST',
    body: {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
    },
  });
}
