import { apiGet, apiPatch, apiPost, apiPut, http } from '@/services/hrms/client';

export type EmsScope = 'me' | 'team' | 'organization';

export interface EmsMenu {
  trackingEnabled: boolean;
  selfView: boolean;
  notice?: string | null;
  items: { key: string; label: string }[];
}

export interface EmsPerson {
  employeeId: string;
  name: string;
  code: string;
  department?: string | null;
  activeSeconds: number;
  idleSeconds: number;
  productiveSeconds: number;
  appCount: number;
  screenshotCount: number;
  online: boolean;
  lastSeenUtc?: string | null;
  productivityPercent: number;
}

export interface EmsBoard {
  scope: EmsScope;
  date: string;
  trackingEnabled: boolean;
  notice?: string | null;
  workWindow: string;
  hint?: string | null;
  activeSeconds: number;
  idleSeconds: number;
  productiveSeconds: number;
  onlineCount: number;
  productivityPercent: number;
  people: EmsPerson[];
}

export interface EmsSample {
  timestampUtc: string;
  activeSeconds: number;
  appName?: string | null;
  domain?: string | null;
  windowTitle?: string | null;
  category?: string | null;
}

export interface EmsAppRow {
  name: string;
  domain?: string | null;
  seconds: number;
  category?: string | null;
}

export interface EmsTimeline {
  employeeId: string;
  name: string;
  code: string;
  samples: EmsSample[];
  apps: EmsAppRow[];
}

export interface EmsScreenshot {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  capturedAtUtc: string;
  relativePath: string;
  blurred: boolean;
  viewCount: number;
}

export interface EmsDevice {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  machineName: string;
  agentVersion?: string | null;
  lastHeartbeatUtc?: string | null;
  online: boolean;
  isAuthorized: boolean;
  osVersion?: string | null;
  localIp?: string | null;
}

export interface EmsDevices {
  canManage: boolean;
  devices: EmsDevice[];
}

export interface EmsPolicy {
  enabled: boolean;
  selfView: boolean;
  blurScreenshots: boolean;
  trackWeekends: boolean;
  retentionDays: number;
  idleThresholdSeconds: number;
  screenshotIntervalSeconds: number;
  /** How many screenshots within each interval (default 5 every 5 minutes). */
  screenshotsPerInterval: number;
  workdayStartMinutes: number;
  workdayEndMinutes: number;
  noticeText?: string | null;
}

export interface EmsGrant {
  roleKey: string;
  menuKey: string;
  isEnabled: boolean;
}

export interface EmsVisibilityGrant {
  roleKey: string;
  featureKey: string;
  isEnabled: boolean;
}

export interface EmsCategory {
  kind: string;
  pattern: string;
  category: string;
  weight: number;
}

export interface EmsSettings {
  canEdit: boolean;
  enrollmentKey?: string | null;
  policy: EmsPolicy;
  grants: EmsGrant[];
  visibilityGrants: EmsVisibilityGrant[];
  categories: EmsCategory[];
}

function offsetMinutes() {
  return new Date().getTimezoneOffset();
}

export function getEmsMenu() {
  return apiGet<EmsMenu>('/v1/ems/menu');
}

export function getEmsBoard(scope: EmsScope, date: string) {
  return apiGet<EmsBoard>('/v1/ems/board', { params: { scope, date, offsetMinutes: offsetMinutes() } });
}

export function getEmsTimeline(scope: EmsScope, date: string, employeeId: string) {
  return apiGet<EmsTimeline>('/v1/ems/timeline', {
    params: { scope, date, employeeId, offsetMinutes: offsetMinutes() },
  });
}

export function getEmsScreenshots(scope: EmsScope, date: string, employeeId?: string) {
  return apiGet<EmsScreenshot[]>('/v1/ems/screenshots', {
    params: { scope, date, employeeId, offsetMinutes: offsetMinutes() },
  });
}

export function openEmsScreenshot(id: string) {
  return apiGet<EmsScreenshot>(`/v1/ems/screenshots/${id}`);
}

/**
 * GET an image as a Blob. axios `responseType: 'blob'` also wraps JSON error bodies in a Blob,
 * so verify the payload really is an image and surface the server message otherwise.
 */
export async function fetchImageBlob(path: string, params?: Record<string, unknown>): Promise<Blob> {
  const response = await http.get<Blob>(path, {
    params,
    responseType: 'blob',
    // apiClient defaults to Accept/Content-Type application/json; that can break image GETs.
    headers: { Accept: 'image/*,*/*;q=0.8', 'Content-Type': undefined },
  });
  const blob = response.data;
  if (!(blob instanceof Blob) || blob.size === 0) {
    throw new Error('Screenshot image could not be loaded.');
  }

  const headerType = String(
    response.headers?.['content-type'] ?? response.headers?.['Content-Type'] ?? '',
  ).toLowerCase();
  const blobType = String(blob.type ?? '').toLowerCase();
  const contentType = headerType || blobType;

  // Some browsers leave blob.type empty even for valid JPEGs; sniff magic bytes as a fallback.
  const looksLikeJson = /json|text\/plain|text\/html/.test(contentType);
  if (looksLikeJson) {
    let message = 'Screenshot image could not be loaded.';
    try {
      const body = JSON.parse(await blob.text()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // keep default
    }
    throw new Error(message);
  }

  if (contentType.startsWith('image/')) {
    return blob;
  }

  const header = new Uint8Array(await blob.slice(0, 3).arrayBuffer());
  const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const isPng = header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e;
  if (isJpeg || isPng) {
    return blob;
  }

  throw new Error('Screenshot image could not be loaded.');
}

export function getEmsScreenshotImage(id: string) {
  return fetchImageBlob(`/v1/ems/screenshots/${id}/image`);
}

export function getEmsDevices() {
  return apiGet<EmsDevices>('/v1/ems/devices');
}

export function updateEmsDevice(id: string, isAuthorized: boolean) {
  return apiPatch<EmsDevice>(`/v1/ems/devices/${id}`, { isAuthorized });
}

export function getEmsSettings() {
  return apiGet<EmsSettings>('/v1/ems/settings');
}

export function saveEmsSettings(settings: EmsSettings) {
  return apiPut<EmsSettings>('/v1/ems/settings', settings);
}

export function rotateEmsKey() {
  return apiPost<EmsSettings>('/v1/ems/settings/rotate-key');
}
