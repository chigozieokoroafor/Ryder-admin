import { apiRequest } from '../../../utils/api';

export interface OrganizationChecks {
  organizationProfile: boolean;
  settlementConfiguration: boolean;
  bankAccount: boolean;
  busStops: boolean;
  routesPricing: boolean;
  firstDriver: boolean;
}

export interface OrganizationChecksApiResponse {
  status?: string;
  message?: string;
  data?: Partial<OrganizationChecks>;
  organizationProfile?: boolean;
  settlementConfiguration?: boolean;
  bankAccount?: boolean;
  busStops?: boolean;
  routesPricing?: boolean;
  firstDriver?: boolean;
}

export const DEFAULT_ORGANIZATION_CHECKS: OrganizationChecks = {
  organizationProfile: true,
  settlementConfiguration: false,
  bankAccount: false,
  busStops: false,
  routesPricing: false,
  firstDriver: false,
};

export async function fetchOrganizationChecks(): Promise<OrganizationChecks> {
  const response = await apiRequest<OrganizationChecksApiResponse>('/api/organization/checks', {
    method: 'GET',
  });

  const raw: Partial<OrganizationChecks> =
    response?.data && typeof response.data === 'object' ? response.data : response;

  return {
    organizationProfile: Boolean(raw?.organizationProfile),
    settlementConfiguration: Boolean(raw?.settlementConfiguration),
    bankAccount: Boolean(raw?.bankAccount),
    busStops: Boolean(raw?.busStops),
    routesPricing: Boolean(raw?.routesPricing),
    firstDriver: Boolean(raw?.firstDriver),
  };
}

export function areAllChecksComplete(checks: OrganizationChecks): boolean {
  return (
    checks.organizationProfile &&
    checks.settlementConfiguration &&
    checks.bankAccount &&
    checks.busStops &&
    checks.routesPricing &&
    checks.firstDriver
  );
}

export function checksToCompletedStepIds(checks: OrganizationChecks): number[] {
  const ids: number[] = [];
  if (checks.organizationProfile) ids.push(1);
  if (checks.settlementConfiguration) ids.push(2);
  if (checks.bankAccount) ids.push(3);
  if (checks.busStops) ids.push(4);
  if (checks.routesPricing) ids.push(5);
  if (checks.firstDriver) ids.push(6);
  return ids;
}

// ---------- Settlement configuration ----------

export interface SettlementConfiguration {
  uid: string;
  organizationUid: string;
  settlementFrequency: string;
  payoutDay: string;
  driverSplitPercentage: number;
  organizationSplitPercentage: number;
  createdAt: string;
  updatedAt: string;
}

export interface SettlementConfigurationData {
  isConfigured: boolean;
  configuration: SettlementConfiguration | null;
}

export interface SettlementConfigurationResponse {
  status: string;
  data: SettlementConfigurationData;
  message: string;
}

export const SETTLEMENT_FREQUENCY_OPTIONS: { value: string; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

export const PAYOUT_DAY_OPTIONS: { value: string; label: string }[] = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
];

export function toOptionLabel(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : value;
}

export async function fetchSettlementConfiguration(): Promise<SettlementConfigurationData> {
  const response = await apiRequest<SettlementConfigurationResponse>(
    '/api/organization/settlements/configuration',
    { method: 'GET' }
  );

  return {
    isConfigured: Boolean(response?.data?.isConfigured),
    configuration: response?.data?.configuration ?? null,
  };
}

export interface SaveSettlementConfigurationPayload {
  settlementFrequency: string;
  payoutDay: string;
  driverSplitPercentage: number;
}

export interface SaveSettlementConfigurationResponse {
  status: string;
  data: SettlementConfiguration;
  message: string;
}

export async function saveSettlementConfiguration(
  settlementFrequency: string,
  payoutDay: string,
  driverSplitPercentage: number
): Promise<SaveSettlementConfigurationResponse> {
  const payload: SaveSettlementConfigurationPayload = {
    settlementFrequency: toOptionLabel(settlementFrequency),
    payoutDay: toOptionLabel(payoutDay),
    driverSplitPercentage,
  };

  return apiRequest<SaveSettlementConfigurationResponse>(
    '/api/organization/settlements/configuration',
    { method: 'PUT', body: payload }
  );
}
