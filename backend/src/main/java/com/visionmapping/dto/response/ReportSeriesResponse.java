package com.visionmapping.dto.response;

/**
 * V51 FR-51-01: one series of saved reports, for a card on the Reports list.
 * cadence is MONTHLY, WEEKLY, QUARTERLY, MIXED or OTHER, read from the
 * reports' periods. latest is the newest report in the series (without its
 * figures), with who can see it.
 */
public record ReportSeriesResponse(Long seriesId, String scopeKind, String scopeLabel, String cadence, int reports, int finals,
                                   SavedReportResponse latest) {
}
