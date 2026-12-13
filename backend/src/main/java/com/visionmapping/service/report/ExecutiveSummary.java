package com.visionmapping.service.report;

import com.visionmapping.dto.response.ManagementReportResponse;
import java.util.List;
import java.util.Map;

/**
 * V50 (FR-50-02, NFR-50-05): the report's opening sentences, from one
 * source for the screen, the shared view, the PDF and the deck, so what the
 * user reads before sending is what the reader gets. Three sentences built
 * by fixed rules (MR-FR-24): goal health, overdue work, support needed.
 */
public final class ExecutiveSummary {

    private ExecutiveSummary() {
    }

    public static List<String> sentences(ManagementReport report, ManagementReportResponse summary, ReportText text) {
        Map<String, Long> health = summary.headline().goalsByHealth();
        long overdue = summary.headline().overdueTasks();
        int support = ReportLists.support(report, text).size();
        return List.of(
                text.format(ReportText.Key.SENTENCE_HEALTH, health.getOrDefault("GREEN", 0L), health.getOrDefault("AMBER", 0L),
                        health.getOrDefault("RED", 0L), health.getOrDefault("DONE", 0L) + health.getOrDefault("DONE_OPEN_WORK", 0L)),
                overdue == 0 ? text.get(ReportText.Key.SENTENCE_NOTHING_OVERDUE) : text.format(ReportText.Key.SENTENCE_OVERDUE, overdue),
                support == 0 ? text.get(ReportText.Key.SENTENCE_NO_SUPPORT) : text.format(ReportText.Key.SENTENCE_SUPPORT, support));
    }

    /** The Summary with its sentences in the given language, for a response that leaves the server; never stored. */
    public static ManagementReportResponse attach(ManagementReport report, ManagementReportResponse summary, String language) {
        return summary.withExecutiveSummary(sentences(report, summary, ReportText.of(language)));
    }
}
