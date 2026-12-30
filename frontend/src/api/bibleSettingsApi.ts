import { apiClient } from './apiClient';
import { stepUpHeader } from './stepUpApi';
import type { BibleSettings } from '../types/bibleSettings';

// V140 (FR-140-01): the admin's YouVersion connection. The key goes to the server once and never comes back.

export function getBibleSettings(token: string) {
  return apiClient<BibleSettings>('/admin/bible-settings', { token });
}

export function updateBibleSettings(token: string, khmerVersionId: number, useForKhmer?: boolean) {
  return apiClient<BibleSettings>('/admin/bible-settings', { method: 'PUT', token, body: JSON.stringify({ khmerVersionId, useForKhmer }) });
}

export function saveBibleAppKey(token: string, appKey: string, stepUp?: number) {
  return apiClient<BibleSettings>('/admin/bible-settings/app-key', { method: 'PUT', token, headers: stepUpHeader(stepUp), body: JSON.stringify({ appKey }) });
}

export function removeBibleAppKey(token: string, stepUp?: number) {
  return apiClient<BibleSettings>('/admin/bible-settings/app-key', { method: 'DELETE', token, headers: stepUpHeader(stepUp) });
}

export function testBibleConnection(token: string) {
  return apiClient<BibleSettings>('/admin/bible-settings/test', { method: 'POST', token });
}
