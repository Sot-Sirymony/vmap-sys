import { API_BASE_URL, apiClient, apiErrorFrom } from './apiClient';
import type { SharedReport } from '../types/vision';

/**
 * V19 (BRD 19.0.0, RM-FR-47): a shared final report, opened without signing
 * in. An ended, a stopped and an unknown link are the same 404 ("This report is no longer shared").
 * V110 (FR-110-16): language asks for the sentences and rows VMS writes in it; the report's own when left out.
 */
export function getSharedReport(shareToken: string, language?: string) {
  return apiClient<SharedReport>(`/public/reports/${encodeURIComponent(shareToken)}${language ? `?language=${language}` : ''}`);
}

/** The shared report as a PDF, with only the shared sections. */
export async function downloadSharedReportPdf(shareToken: string, language: string) {
  const response = await fetch(`${API_BASE_URL}/public/reports/${encodeURIComponent(shareToken)}.pdf?language=${language}`, { referrerPolicy: 'no-referrer' });
  if (!response.ok) {
    throw await apiErrorFrom(response);
  }
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const fileName = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? 'Management_Report.pdf';
  return { blob: await response.blob(), fileName };
}
