package com.visionmapping.service.report;

import com.visionmapping.dto.response.ManagementReportResponse;
import com.visionmapping.service.report.ReportRules.Health;
import com.visionmapping.service.report.ReportText.Key;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * V50 (FR-50-02, NFR-50-05): the report's opening sentences, from one
 * source for the screen, the shared view, the PDF and the deck, so what the
 * user reads before sending is what the reader gets. Three sentences built
 * by fixed rules (MR-FR-24): goal health, overdue work, support needed. V125
 * (FR-125-06): the first is a headline that names the worst state first.
 */
public final class ExecutiveSummary {

    private ExecutiveSummary() {
    }

    public static List<String> sentences(ManagementReport report, ManagementReportResponse summary, ReportText text) {
        long overdue = summary.headline().overdueTasks();
        int support = ReportLists.support(report, text).size();
        return List.of(
                text.format(Key.HEADLINE_END, headline(summary.headline().goalsByHealth(), text)),
                overdue == 0 ? text.get(Key.SENTENCE_NOTHING_OVERDUE) : text.format(Key.SENTENCE_OVERDUE, overdue),
                support == 0 ? text.get(Key.SENTENCE_NO_SUPPORT) : text.format(Key.SENTENCE_SUPPORT, support));
    }

    /**
     * V125 (FR-125-06, BR-125-2): the first that fits, over the goals still open: some off track, some at risk, all on
     * track, all done. The worst state always comes first. When some goals are done, the others are called "open goals",
     * so "All 2 open goals are on track" never reads as all five.
     */
    static String headline(Map<String, Long> health, ReportText text) {
        long off = health.getOrDefault(Health.RED.name(), 0L);
        long risk = health.getOrDefault(Health.AMBER.name(), 0L);
        long open = off + risk + health.getOrDefault(Health.GREEN.name(), 0L);
        long done = health.getOrDefault(Health.DONE.name(), 0L) + health.getOrDefault(Health.DONE_OPEN_WORK.name(), 0L);
        if (open + done == 0) {
            return text.get(Key.NO_GOALS);
        }
        if (open == 0) {
            return all(done, Health.DONE, false, text);
        }
        if (off == 0 && risk == 0) {
            return all(open, Health.GREEN, done > 0, text);
        }
        Health worst = off > 0 ? Health.RED : Health.AMBER;
        if (open == 1) {
            return all(1, worst, done > 0, text);
        }
        long count = off > 0 ? off : risk;
        String some = text.format(Key.HEADLINE_SOME, count, open, text.get(done > 0 ? Key.WORD_OPEN_GOALS : Key.WORD_GOALS), verb(count),
                word(worst, text));
        return off > 0 && risk > 0 ? some + text.format(Key.HEADLINE_AND, risk, verb(risk), word(Health.AMBER, text)) : some;
    }

    private static String all(long count, Health health, boolean othersDone, ReportText text) {
        return count == 1
                ? text.format(Key.HEADLINE_ONE, text.get(othersDone ? Key.WORD_OPEN_GOAL : Key.WORD_GOAL), word(health, text))
                : text.format(Key.HEADLINE_ALL, count, text.get(othersDone ? Key.WORD_OPEN_GOALS : Key.WORD_GOALS), word(health, text));
    }

    /** English only; the Khmer texts leave it out. */
    private static String verb(long count) {
        return count == 1 ? "is" : "are";
    }

    private static String word(Health health, ReportText text) {
        return text.health(health).toLowerCase(Locale.ROOT);
    }

    /** The Summary with its sentences in the given language, for a response that leaves the server; never stored. */
    public static ManagementReportResponse attach(ManagementReport report, ManagementReportResponse summary, String language) {
        return summary.withExecutiveSummary(sentences(report, summary, ReportText.of(language)));
    }
}
