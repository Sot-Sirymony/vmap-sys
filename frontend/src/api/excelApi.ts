import { apiClient, authorizedFetch, reportSessionEnded } from './apiClient';
import type { ExcelImportCheck, ExcelImportSummary, ExistingRows, UndoableImport } from '../types/vision';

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

function withFile(file: File) {
  const body = new FormData();
  body.append('file', file);
  return body;
}

/** V108 (FR-110-06): looks at the file and changes nothing. */
export function checkExcelWorkbook(token: string, file: File) {
  return apiClient<ExcelImportCheck>('/excel/import/check', { method: 'POST', token, body: withFile(file) });
}

export function importExcelWorkbook(token: string, file: File, existing: ExistingRows) {
  return apiClient<ExcelImportSummary>(`/excel/import?existing=${existing}`, { method: 'POST', token, body: withFile(file) });
}

/** V108 (FR-108-33): the imports of the last 7 days that can be undone. */
export function listUndoableImports(token: string) {
  return apiClient<UndoableImport[]>('/excel/imports', { token });
}

/** `includeNewer`: the person knows that what they added under these records since goes along. */
export function undoImport(token: string, id: number, includeNewer: boolean) {
  return apiClient<void>(`/excel/imports/${id}/undo?includeNewer=${includeNewer}`, { method: 'POST', token });
}
