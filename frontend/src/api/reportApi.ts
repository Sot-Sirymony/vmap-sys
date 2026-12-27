import { apiClient, authorizedFetch, clearApiCache, problemMessage, reportSessionEnded } from './apiClient';
import type { ManagementReport, Priority, ReportHealth, ReportPeriodKind, ReportRow, ReportSection } from '../types/vision';

/**
 * V18 MR-FR-03: at most one of areaId and dreamId; neither means all dreams.
 * V19 RM-FR-06: a period preset, or CUSTOM with from and to (yyyy-MM-dd);
 * no period means this month. RM-FR-10: optional filters; empty means any,
 * and completed goals are included unless includeCompleted is false.
 */
export type ReportFilter = {
  areaId?: number;
  dreamId?: number;
  period?: ReportPeriodKind;
  from?: string;
  to?: string;
  priorities?: Priority[];
  owner?: string;
  healths?: ReportHealth[];
  includeCompleted?: boolean;
  /** V19 RM-FR-32: a final saved report on the same scope to compare with. */
  compareTo?: number;
};

function query(filter: ReportFilter) {
  const params = new URLSearchParams();
  if (filter.dreamId) params.set('dreamId', String(filter.dreamId));
  else if (filter.areaId) params.set('areaId', String(filter.areaId));
  if (filter.period) params.set('period', filter.period);
  if (filter.period === 'CUSTOM' && filter.from && filter.to) {
    params.set('from', filter.from);
    params.set('to', filter.to);
  }
  if (filter.priorities?.length) params.set('priority', filter.priorities.join(','));
  if (filter.owner?.trim()) params.set('owner', filter.owner.trim());
  if (filter.healths?.length) params.set('health', filter.healths.join(','));
  if (filter.includeCompleted === false) params.set('includeCompleted', 'false');
  if (filter.compareTo) params.set('compareTo', String(filter.compareTo));
  const text = params.toString();
  return text ? `?${text}` : '';
}

/** V50 FR-50-02: language sets the executive summary's language (English when left out). */
export function getManagementReport(token: string, filter: ReportFilter, language?: string) {
  const text = query(filter);
  const suffix = language ? `${text ? '&' : '?'}language=${language}` : '';
  return apiClient<ManagementReport>(`/reports/management${text}${suffix}`, { token });
}

/** V19 RM-FR-13: the Details tab's rows for the same scope, period and filters, issues in the given language. */
export async function getReportRows(token: string, filter: ReportFilter, language: string) {
  const separator = query(filter) ? '&' : '?';
  const result = await apiClient<{ rows: ReportRow[] }>(`/reports/management/rows${query(filter)}${separator}language=${language}`, { token });
  return result.rows;
}

/**
 * V18 MR-FR-31: the deck's title (default "Progress report") and whether the title slide names the participant.
 * V19 RM-FR-39: the sections to include in either file; left out means the default (all, or a saved report's choice).
 */
export type DeckOptions = { title?: string; includeName?: boolean; sections?: ReportSection[] };

/** The query string a file download adds: the deck options for a deck, and the sections for both. */
export function fileOptions(format: ReportFormat, options: DeckOptions) {
  const deck = format === 'pptx'
    ? `${options.title?.trim() ? `&title=${encodeURIComponent(options.title.trim())}` : ''}${options.includeName === false ? '&includeName=false' : ''}`
    : '';
  return `${deck}${options.sections?.length ? `&sections=${options.sections.join(',')}` : ''}`;
}

/** V18 MR-FR-15, MR-FR-23, V19 RM-FR-42: the report's files. */
/** V125 FR-125-30: html is one web page, for a final report only. */
export type ReportFormat = 'xlsx' | 'pptx' | 'pdf' | 'html';

/**
 * Downloads the report as a file for the same scope as the Summary. The name
 * comes from the server's Content-Disposition, which is built from the scope,
 * never from free text.
 */
export async function downloadManagementReport(
  token: string,
  filter: ReportFilter,
  format: ReportFormat,
  language: string,
  deck: DeckOptions = {},
) {
  const separator = query(filter) ? '&' : '?';
  return fetchReportFile(`/reports/management.${format}${query(filter)}${separator}language=${language}${fileOptions(format, deck)}`,
    token, format);
}

/**
 * Downloads a report file. The name comes from the server's
 * Content-Disposition, which is built from the scope or a cleaned report
 * name, never from raw free text.
 */
/**
 * V51 FR-51-16: the file name from Content-Disposition. A name in another script (Khmer) comes as
 * filename*=UTF-8''…, which is preferred; an ASCII name as filename="…".
 */
export function fileNameFrom(disposition: string): string | null {
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded.trim());
    } catch {
      // A malformed name: fall back to the plain one.
    }
  }
  return /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? null;
}

export async function fetchReportFile(path: string, token: string, format: ReportFormat) {
  const response = await authorizedFetch(path, { method: 'GET' }, token);
  if (!response.ok) {
    reportSessionEnded(response, token);
    let message = `Download failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { detail?: string; message?: string };
      message = problemMessage(body) ?? message;
    } catch {
      // Not JSON: keep the status message.
    }
    throw new Error(message);
  }
  // V125: the server has added this file to the download history, so a kept answer is out of date.
  clearApiCache();
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const fileName = fileNameFrom(disposition) ?? `Management_Report.${format}`;
  return { blob: await response.blob(), fileName };
}
