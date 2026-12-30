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
  if (normalized.includes('pending') || normalized.includes('awaiting')) {
    return 'driver-status-badge status-pending';
  }
  if (normalized.includes('deactivate')) {
    return 'driver-status-badge status-default';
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

export type DriverActionType = 'approve' | 'reject' | 'ban' | 'reinstate' | 'deactivate';

export interface DriverMenuAction {
  type: DriverActionType;
  label: string;
  tone: 'default' | 'danger';
  disabled?: boolean;
}

export function getDriverMenuActions(status: string): DriverMenuAction[] {
  const normalized = (status || '').toLowerCase();

  if (normalized.includes('deactivat')) {
    return [
      { type: 'ban', label: 'Ban driver', tone: 'default', disabled: true },
      { type: 'deactivate', label: 'Deactivate account', tone: 'default', disabled: true },
    ];
  }

  if (normalized.includes('ban')) {
    return [
      { type: 'reinstate', label: 'Reinstate driver', tone: 'default' },
      { type: 'deactivate', label: 'Deactivate account', tone: 'danger' },
    ];
  }

  if (normalized.includes('reject')) {
    return [
      { type: 'approve', label: 'Approve', tone: 'default' },
    ];
  }

  if (normalized.includes('awaiting') || normalized.includes('pending')) {
    return [
      { type: 'approve', label: 'Approve', tone: 'default' },
      { type: 'reject', label: 'Reject', tone: 'danger' },
      { type: 'ban', label: 'Ban driver', tone: 'default' },
      { type: 'deactivate', label: 'Deactivate account', tone: 'danger' },
    ];
  }

  return [
    { type: 'ban', label: 'Ban driver', tone: 'default' },
    { type: 'deactivate', label: 'Deactivate account', tone: 'danger' },
  ];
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

export type DriverStatusAction = 'approved' | 'rejected' | 'banned' | 'deactivated';

export const DRIVER_ACTION_PAYLOAD_MAP: Record<DriverActionType, DriverStatusAction> = {
  approve: 'approved',
  reinstate: 'approved',
  reject: 'rejected',
  ban: 'banned',
  deactivate: 'deactivated',
};

export interface ApproveDriverPayload {
  driverId: string;
  action: DriverStatusAction;
}

export interface ApproveDriverResponse {
  status?: string;
  msg?: string;
  message?: string;
  data?: Record<string, unknown>;
}

export async function reviewDriverProfile(
  driverId: string,
  action: DriverStatusAction
): Promise<ApproveDriverResponse> {
  const payload: ApproveDriverPayload = {
    driverId,
    action,
  };

  return apiRequest<ApproveDriverResponse>('/api/organization/rider/approve', {
    method: 'POST',
    body: payload,
  });
}
