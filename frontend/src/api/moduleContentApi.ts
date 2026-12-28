import { apiClient } from './apiClient';
import type { ModuleContent, ModuleContentRequest } from '../types/vision';

export function listModuleContent(token: string, language: string) {
  return apiClient<ModuleContent[]>(`/admin/modules?language=${language}`, { token });
}

export function updateModuleContent(token: string, number: number, language: string, request: ModuleContentRequest) {
  return apiClient<ModuleContent>(`/admin/modules/${number}/content/${language}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(request),
  });
}

/** V119 (FR-119-10): swaps the text with the one from before the last save. */
export function restoreModuleContent(token: string, number: number, language: string, version: number) {
  return apiClient<ModuleContent>(`/admin/modules/${number}/content/${language}/restore`, {
    method: 'POST',
    token,
    body: JSON.stringify({ version }),
  });
}

export function reorderModules(token: string, orderedNumbers: number[]) {
  return apiClient<void>('/admin/modules/order', {
    method: 'PUT',
    token,
    body: JSON.stringify({ orderedNumbers }),
  });
}
