import { apiDownload, apiGet, apiPost, apiPut } from '@/services/hrms/client';

import { fetchImageBlob } from './ems.api';

export interface EmsBridgeDashboardKpis {
  totalEmployees: number;
  activeTrackedEmployees: number;
  onlineDevices: number;
  totalDevices: number;
  systemUptimePct: number;
  userActivePct: number;
  lowActivityCount: number;
  pendingEnrollmentCount: number;
  totalTimeSpentFormatted?: string | null;
  totalMachineActiveFormatted?: string | null;
  totalUserActiveFormatted?: string | null;
}

export interface EmsBridgeFleetSummary {
  generatedUtc: string;
  total: number;
  online: number;
  offline: number;
}

export interface EmsBridgeProductivitySlice {
  key: string;
  label: string;
  totalSeconds: number;
}

export interface EmsBridgeHourlyActive {
  hourBlock: string;
  displayHour?: string | null;
  totalSystemMinutes: number;
  activeUserMinutes: number;
  idleMinutes: number;
}

export interface EmsBridgeDashboard {
  date: string;
  kpis: EmsBridgeDashboardKpis;
  fleet: EmsBridgeFleetSummary;
  productivityBreakdown: EmsBridgeProductivitySlice[];
  activeByHour: EmsBridgeHourlyActive[];
  integrationEnabled?: boolean;
  integrationMessage?: string | null;
}

export interface EmsBridgeEmployeeRow {
  publicId: string;
  emsEmployeeId?: number | null;
  empCode?: string | null;
  fullName?: string | null;
  department?: string | null;
  designation?: string | null;
  machineName?: string | null;
  localIp?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  totalDurationSeconds: number;
  totalTimeSpent?: string | null;
  systemProductivityPct: number;
  userActiveProductivityPct: number;
  status?: string | null;
}

export interface EmsBridgeFleetDevice {
  deviceId: number;
  machineName?: string | null;
  macAddress?: string | null;
  osVersion?: string | null;
  localIpAddress?: string | null;
  agentVersion?: string | null;
  blurScreenshots?: boolean;
  captureProfile?: string | null;
  isActive: boolean;
  isAuthorized: boolean;
  isPrimary?: boolean;
  firstRegisteredUtc?: string | null;
  lastHeartbeatUtc?: string | null;
  online: boolean;
  empCode?: string | null;
  fullName?: string | null;
  location?: string | null;
}

export interface EmsBridgeFleetHealth {
  generatedUtc: string;
  total: number;
  online: number;
  offline: number;
  devices?: EmsBridgeFleetDevice[] | null;
}

export interface EmsBridgeSettingsCapabilities {
  defaultEnrollmentTicketTtlMinutes: number;
  maxEnrollmentTicketTtlMinutes: number;
  enrollmentTicketsAreSingleUse: boolean;
  deviceAuthorizationSupported: boolean;
  emsMasterScreenshotRetentionDays: number;
  emsMasterActivityRetentionDays: number;
  automaticDeviceRevokeSupported: boolean;
  agentUpdatePolicySupported: boolean;
  captureOnLockSleepSupported: boolean;
  auditLogRetentionConfigurable: boolean;
  effectiveScreenshotIntervalSeconds?: number;
}

export interface EmsBridgeSettingsHealth {
  integrationEnabled: boolean;
  emsMasterBaseUrl?: string | null;
  configuredAgentVersion?: string | null;
  agentInstallerConfigured: boolean;
  emsMasterHealth?: {
    reachable: boolean;
    status?: string | null;
    detail?: string | null;
    latencyMilliseconds?: number | null;
    checkedAtUtc?: string | null;
  } | null;
  capabilities?: EmsBridgeSettingsCapabilities | null;
  ingestMode?: string | null;
  nativeAgentIngestEnabled?: boolean;
}

export interface EmsBridgeEnrollmentTicketRequest {
  employeePublicId?: string | null;
  ttlMinutes?: number | null;
}

export interface EmsBridgeEnrollmentTicketResult {
  ticket?: string | null;
  expiresAtUtc: string;
  empCode: string;
  ticketReleased: boolean;
}

export interface EmsBridgeEnrollmentStatus {
  employeePublicId: string;
  employeeCode: string;
  hasMapping: boolean;
  emsEmployeeId?: number | null;
  deviceOnline: boolean;
  deviceAuthorized: boolean;
  machineName?: string | null;
  lastHeartbeatUtc?: string | null;
  agentVersion?: string | null;
  accessEnabled?: boolean;
  accessSource?: string | null;
  accessDeniedReason?: string | null;
  agentStatus?: string | null;
  ticketStatus?: string | null;
  ticketExpiresAtUtc?: string | null;
  registeredDeviceCount?: number;
  effectiveScreenshotIntervalSeconds?: number;
}

export interface EmsEmployeeAccessStats {
  totalEligibleEmployees: number;
  emsEnabledEmployees: number;
  agentsRegistered: number;
  agentsActive: number;
  pendingInstallation: number;
  disabledEmployees: number;
  globalEmsEnabled: boolean;
  effectiveScreenshotIntervalSeconds: number;
}

export interface EmsEmployeeAccessListItem {
  employeePublicId: string;
  employeeCode: string;
  fullName: string;
  department?: string | null;
  departmentId?: number | null;
  designation?: string | null;
  employmentStatus: string;
  isActive: boolean;
  emsAccessEnabled: boolean;
  accessSource: string;
  agentStatus: string;
  ticketStatus: string;
  ticketExpiresAtUtc?: string | null;
  registeredDeviceCount: number;
  lastHeartbeatUtc?: string | null;
  lastActivityUtc?: string | null;
  emsEmployeeId?: number | null;
  hasMapping: boolean;
}

export interface EmsEmployeeAccessListResult {
  items: EmsEmployeeAccessListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  stats: EmsEmployeeAccessStats;
}

export interface EmsEmployeeAccessDevice {
  deviceId: number;
  machineName?: string | null;
  osVersion?: string | null;
  agentVersion?: string | null;
  online: boolean;
  isAuthorized: boolean;
  firstRegisteredUtc?: string | null;
  lastHeartbeatUtc?: string | null;
}

export interface EmsEmployeeAccessTimelineStep {
  key: string;
  label: string;
  completed: boolean;
  detail?: string | null;
  atUtc?: string | null;
}

export interface EmsEmployeeAccessDetail {
  summary: EmsEmployeeAccessListItem;
  devices: EmsEmployeeAccessDevice[];
  timeline: EmsEmployeeAccessTimelineStep[];
  effectiveScreenshotIntervalSeconds: number;
  effectivePolicyNote?: string | null;
}

export interface EmsDepartmentAccessRow {
  departmentId: number;
  departmentName: string;
  isEnabled: boolean;
  eligibleEmployeeCount: number;
}

export interface EmsDepartmentAccessPreview {
  departmentId: number;
  departmentName: string;
  enabled: boolean;
  eligibleEmployeeCount: number;
  willEnableCount: number;
  willDisableCount: number;
  affectedEmployees: EmsEmployeeAccessListItem[];
}

export interface EmsEmployeeAccessBulkResult {
  requested: number;
  succeeded: number;
  skipped: number;
  messages: string[];
}

export interface EmsEmployeeAccessTicketResult {
  employeePublicId: string;
  empCode: string;
  ticket?: string | null;
  ticketReleased: boolean;
  expiresAtUtc: string;
  ticketStatus: string;
}

export interface EmsBridgeEmployeeActivity {
  employee?: {
    employeeId: number;
    empCode?: string | null;
    fullName?: string | null;
    department?: string | null;
    designation?: string | null;
  } | null;
  summary?: {
    checkIn?: string | null;
    checkOut?: string | null;
    totalDuration?: string | null;
    systemProductivityPct: number;
    userActiveProductivityPct: number;
  } | null;
  hourlyCharts?: EmsBridgeHourlyActive[] | null;
}

export interface EmsBridgeApplicationRow {
  windowTitle?: string | null;
  processName?: string | null;
  applicationName?: string | null;
  category?: string | null;
  totalSeconds: number;
  activeSeconds: number;
  frequency: number;
  deviceName?: string | null;
  firstActive?: string | null;
  lastActive?: string | null;
}

export interface EmsBridgeWebsiteRow {
  logId: number;
  browser?: string | null;
  fullUrl?: string | null;
  domain?: string | null;
  pageTitle?: string | null;
  visitTime?: string | null;
  durationSeconds: number;
  category?: string | null;
  deviceName?: string | null;
  visitStartedUtc?: string | null;
}

export interface EmsBridgeUsageApplicationRow {
  employeePublicId?: string | null;
  empCode?: string | null;
  fullName?: string | null;
  department?: string | null;
  application: string;
  processName?: string | null;
  category: string;
  deviceName?: string | null;
  totalSeconds: number;
  firstActive?: string | null;
  lastActive?: string | null;
  sampleCount: number;
}

export interface EmsBridgeUsageWebsiteRow {
  employeePublicId?: string | null;
  empCode?: string | null;
  fullName?: string | null;
  department?: string | null;
  domain: string;
  category: string;
  deviceName?: string | null;
  totalSeconds: number;
  visitCount: number;
  firstVisited?: string | null;
  lastVisited?: string | null;
}

export interface EmsBridgeUsageSummary {
  totalApplications: number;
  totalApplicationSeconds: number;
  productiveApplicationSeconds: number;
  totalWebsites: number;
  totalWebsiteSeconds: number;
}

export interface EmsBridgeUsagePayload {
  startDate: string;
  endDate: string;
  summary: EmsBridgeUsageSummary;
  applications: EmsBridgeUsageApplicationRow[];
  websites: EmsBridgeUsageWebsiteRow[];
}

export interface EmsBridgeScreenshotFrame {
  screenshotId: string;
  capturedAtUtc?: string | null;
  capturedAtFormatted?: string | null;
  minute?: number;
  fileSizeBytes?: number;
  resolution?: string | null;
  deviceId?: number | null;
  deviceName?: string | null;
  blurApplied?: boolean;
  processName?: string | null;
  windowTitle?: string | null;
}

export interface EmsBridgeScreenshotSection {
  sectionNumber: number;
  hour?: number | null;
  timeRange?: string | null;
  sectionTitle?: string | null;
  frames: EmsBridgeScreenshotFrame[];
}

export interface EmsBridgeScreenshotsPayload {
  employeeId: number;
  date: string;
  hour?: number | null;
  allDay?: boolean;
  totalHourScreenshots: number;
  sections: EmsBridgeScreenshotSection[];
}

const BRIDGE = '/v1/ems-bridge';

export function getEmsBridgeDashboard(date: string) {
  return apiGet<EmsBridgeDashboard>(`${BRIDGE}/dashboard`, { params: { date } });
}

export function getEmsBridgeEmployees(params: { date: string; department?: string; search?: string }) {
  return apiGet<EmsBridgeEmployeeRow[]>(`${BRIDGE}/employees`, { params });
}

export function getEmsBridgeEmployeeActivity(publicId: string, date: string) {
  return apiGet<EmsBridgeEmployeeActivity>(`${BRIDGE}/employees/${publicId}/activity`, { params: { date } });
}

export function getEmsBridgeEmployeeApplications(publicId: string, date: string) {
  return apiGet<EmsBridgeApplicationRow[]>(`${BRIDGE}/employees/${publicId}/applications`, { params: { date } });
}

export function getEmsBridgeEmployeeWebsites(publicId: string, date: string) {
  return apiGet<EmsBridgeWebsiteRow[]>(`${BRIDGE}/employees/${publicId}/websites`, { params: { date } });
}

export function getEmsBridgeUsage(params: {
  startDate: string;
  endDate: string;
  department?: string;
  search?: string;
  category?: string;
  device?: string;
}) {
  return apiGet<EmsBridgeUsagePayload>(`${BRIDGE}/usage`, { params });
}

export type EmsBridgeAnalyticsTab = 'productivity' | 'apps' | 'websites' | 'activity' | 'devices';

export interface EmsBridgeAnalyticsKpi {
  productivePct: number;
  neutralPct: number;
  nonProductivePct: number;
  totalTrackedSeconds: number;
  employeesTracked: number;
}

export interface EmsBridgeAnalyticsTrendPoint {
  date: string;
  productivePct: number;
  neutralPct: number;
  nonProductivePct: number;
  totalSeconds: number;
}

export interface EmsBridgeAnalyticsEmployeeProductivity {
  employeePublicId?: string | null;
  empCode?: string | null;
  fullName?: string | null;
  department?: string | null;
  deviceName?: string | null;
  productiveSeconds: number;
  neutralSeconds: number;
  nonProductiveSeconds: number;
  totalSeconds: number;
  productivityPct: number;
  productivityLabel: string;
}

export interface EmsBridgeAnalyticsDepartmentProductivity {
  department: string;
  employeeCount: number;
  productiveSeconds: number;
  neutralSeconds: number;
  nonProductiveSeconds: number;
  totalSeconds: number;
  productivityPct: number;
}

export interface EmsBridgeAnalyticsActivityRow {
  employeePublicId?: string | null;
  empCode?: string | null;
  fullName?: string | null;
  department?: string | null;
  deviceName?: string | null;
  activityDate?: string | null;
  activeSeconds: number;
  idleSeconds: number;
  totalSeconds: number;
  firstActivity?: string | null;
  lastActivity?: string | null;
  activityPct: number;
}

export interface EmsBridgeAnalyticsDeviceSummary {
  total: number;
  online: number;
  offline: number;
  revoked: number;
}

export interface EmsBridgeAnalyticsPayload {
  tab: string;
  startDate: string;
  endDate: string;
  productivityKpis?: EmsBridgeAnalyticsKpi | null;
  productivityDistribution: { key: string; label: string; totalSeconds: number }[];
  productivityTrend: EmsBridgeAnalyticsTrendPoint[];
  employeeProductivity: EmsBridgeAnalyticsEmployeeProductivity[];
  departmentProductivity: EmsBridgeAnalyticsDepartmentProductivity[];
  usageSummary?: EmsBridgeUsageSummary | null;
  applications: EmsBridgeUsageApplicationRow[];
  websites: EmsBridgeUsageWebsiteRow[];
  activity: EmsBridgeAnalyticsActivityRow[];
  deviceSummary?: EmsBridgeAnalyticsDeviceSummary | null;
  devices: EmsBridgeFleetDevice[];
}

export function getEmsBridgeAnalytics(params: {
  tab: EmsBridgeAnalyticsTab;
  startDate: string;
  endDate: string;
  department?: string;
  employeePublicId?: string;
  device?: string;
  search?: string;
}) {
  return apiGet<EmsBridgeAnalyticsPayload>(`${BRIDGE}/analytics`, { params });
}

export function getEmsBridgeEmployeeScreenshots(
  publicId: string,
  date: string,
  options?: { hour?: number | null; allDay?: boolean },
) {
  const allDay = options?.allDay !== false && (options?.hour == null || options?.allDay === true);
  return apiGet<EmsBridgeScreenshotsPayload>(`${BRIDGE}/employees/${publicId}/screenshots`, {
    params: allDay
      ? { date, allDay: true }
      : { date, hour: options!.hour, allDay: false },
  });
}

export function getEmsBridgeScreenshotImage(screenshotId: string, employeePublicId: string) {
  return fetchImageBlob(`${BRIDGE}/screenshots/${screenshotId}/image`, { employeePublicId });
}

export function getEmsBridgeDevices() {
  return apiGet<EmsBridgeFleetHealth>(`${BRIDGE}/devices`);
}

export function revokeEmsBridgeDevice(deviceId: number) {
  return apiPost<{ success: boolean }>(`${BRIDGE}/devices/${deviceId}/revoke`);
}

export function getEmsBridgeSettingsHealth() {
  return apiGet<EmsBridgeSettingsHealth>(`${BRIDGE}/settings/health`);
}

export function testEmsBridgeConnection() {
  return apiPost<EmsBridgeSettingsHealth>(`${BRIDGE}/settings/test-connection`);
}

export function mintEmsBridgeEnrollmentTicket(body?: EmsBridgeEnrollmentTicketRequest) {
  return apiPost<EmsBridgeEnrollmentTicketResult>(`${BRIDGE}/enrollment-tickets`, body ?? {});
}

export function getEmsBridgeEnrollmentStatus(employeePublicId?: string) {
  const path = employeePublicId
    ? `${BRIDGE}/enrollment-status/${employeePublicId}`
    : `${BRIDGE}/enrollment-status`;
  return apiGet<EmsBridgeEnrollmentStatus>(path);
}

export function downloadEmsBridgeAgent(fallbackName = 'ems-agent-installer') {
  return apiDownload(`${BRIDGE}/agent/download`, fallbackName);
}

const ACCESS = `${BRIDGE}/employee-access`;

export function getEmsEmployeeAccessStats() {
  return apiGet<EmsEmployeeAccessStats>(`${ACCESS}/stats`);
}

export function getEmsEmployeeAccessList(params: {
  search?: string;
  departmentId?: number;
  emsAccess?: string;
  agentStatus?: string;
  sortBy?: string;
  sortDesc?: boolean;
  page?: number;
  pageSize?: number;
}) {
  return apiGet<EmsEmployeeAccessListResult>(ACCESS, { params });
}

export function getEmsEmployeeAccessDetail(employeePublicId: string) {
  return apiGet<EmsEmployeeAccessDetail>(`${ACCESS}/${employeePublicId}`);
}

export function enableEmsEmployeeAccess(employeePublicId: string) {
  return apiPost<{ success: boolean }>(`${ACCESS}/${employeePublicId}/enable`);
}

export function disableEmsEmployeeAccess(employeePublicId: string) {
  return apiPost<{ success: boolean }>(`${ACCESS}/${employeePublicId}/disable`);
}

export function bulkEnableEmsEmployeeAccess(employeePublicIds: string[]) {
  return apiPost<EmsEmployeeAccessBulkResult>(`${ACCESS}/bulk-enable`, { employeePublicIds });
}

export function bulkDisableEmsEmployeeAccess(employeePublicIds: string[]) {
  return apiPost<EmsEmployeeAccessBulkResult>(`${ACCESS}/bulk-disable`, { employeePublicIds });
}

export function setEmsGlobalAccess(enabled: boolean) {
  return apiPut<{ success: boolean }>(`${ACCESS}/global`, { enabled });
}

export function getEmsDepartmentAccessRows() {
  return apiGet<EmsDepartmentAccessRow[]>(`${ACCESS}/departments`);
}

export function previewEmsDepartmentAccess(departmentId: number, enabled: boolean) {
  return apiPost<EmsDepartmentAccessPreview>(`${ACCESS}/departments/preview`, { departmentId, enabled });
}

export function configureEmsDepartmentAccess(departmentId: number, enabled: boolean) {
  return apiPut<{ success: boolean }>(`${ACCESS}/departments`, { departmentId, enabled });
}

export function generateEmsEmployeeAccessTicket(employeePublicId: string, ttlMinutes = 60) {
  return apiPost<EmsEmployeeAccessTicketResult>(
    `${ACCESS}/${employeePublicId}/enrollment-ticket`,
    undefined,
    { params: { ttlMinutes } },
  );
}

export interface EmsMyAgentPolicy {
  screenshotIntervalSeconds: number;
  activityTracking: boolean;
  applicationUsage: boolean;
  websiteUsage: boolean;
  screenshotIntervalLabel: string;
}

export interface EmsMyAgentEnrollment {
  ticketStatus: string;
  maskedTicketId?: string | null;
  generatedAtUtc?: string | null;
  expiresAtUtc?: string | null;
  canGenerateTicket: boolean;
  guidance?: string | null;
}

export interface EmsMyAgentDevice {
  deviceId: number;
  machineName?: string | null;
  osVersion?: string | null;
  agentVersion?: string | null;
  enrollmentStatus: string;
  agentStatus: string;
  online: boolean;
  isAuthorized: boolean;
  firstRegisteredUtc?: string | null;
  lastHeartbeatUtc?: string | null;
}

export interface EmsMyAgentOverview {
  employeePublicId: string;
  employeeCode: string;
  fullName: string;
  integrationEnabled: boolean;
  accessEnabled: boolean;
  accessState: string;
  accessSource?: string | null;
  accessMessage?: string | null;
  overallAgentStatus: string;
  registeredDeviceCount: number;
  activeDeviceCount: number;
  activeEnrollmentTicketCount: number;
  effectiveScreenshotIntervalSeconds: number;
  installerAvailable: boolean;
  configuredAgentVersion?: string | null;
  fleetAvailable: boolean;
  fleetMessage?: string | null;
  policy: EmsMyAgentPolicy;
  enrollment: EmsMyAgentEnrollment;
  devices: EmsMyAgentDevice[];
}

const ME_AGENT = `${BRIDGE}/me/agent`;

export function getMyEmsAgentOverview() {
  return apiGet<EmsMyAgentOverview>(ME_AGENT);
}

export function getMyEmsAgentDevices() {
  return apiGet<EmsMyAgentDevice[]>(`${ME_AGENT}/devices`);
}

export function getMyEmsAgentEnrollment() {
  return apiGet<EmsMyAgentEnrollment>(`${ME_AGENT}/enrollment`);
}

export function refreshMyEmsAgentStatus() {
  return apiGet<EmsMyAgentOverview>(`${ME_AGENT}/status`);
}

export function generateMyEmsEnrollmentTicket(ttlMinutes = 60) {
  return apiPost<EmsBridgeEnrollmentTicketResult>(`${ME_AGENT}/enrollment-ticket`, { ttlMinutes });
}

export function downloadMyEmsAgent(fallbackName = 'ems-agent-installer.exe') {
  return apiDownload(`${ME_AGENT}/download`, fallbackName);
}

export function downloadEmsBridgeReport(
  reportName: string,
  params: Record<string, string | number | undefined>,
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  query.set('format', 'excel');
  const qs = query.toString();
  return apiDownload(`${BRIDGE}/reports/${encodeURIComponent(reportName)}?${qs}`, `${reportName}.xlsx`);
}