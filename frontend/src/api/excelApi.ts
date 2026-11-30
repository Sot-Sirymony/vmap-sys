import { apiClient, authorizedFetch, reportSessionEnded } from './apiClient';
import type { ExcelImportSummary } from '../types/vision';

/** The export gives up after this long instead of waiting for ever. */
export const EXPORT_TIMEOUT_MS = 120_000;

export async function exportExcelWorkbook(token: string, timeoutMs = EXPORT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await authorizedFetch('/excel/export', { method: 'POST', signal: controller.signal }, token);
  } catch (fetchError) {
    if (controller.signal.aborted) {
      throw new Error('The export is taking too long. Please try again in a minute.');
    }
    throw fetchError;
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    reportSessionEnded(response, token);
    throw new Error(`Export failed with status ${response.status}`);
  }

  return response.blob();
}

export function importExcelWorkbook(token: string, file: File) {
  const body = new FormData();
  body.append('file', file);
  return apiClient<ExcelImportSummary>('/excel/import', {
    method: 'POST',
    token,
    body,
  });
}
