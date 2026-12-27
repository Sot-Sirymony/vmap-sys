package com.visionmapping.service.report;

import com.visionmapping.dto.response.ManagementReportResponse;
import com.visionmapping.dto.response.ManagementReportResponse.GoalHealthRow;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.service.report.ManagementReportPdfWriter.Cover;
import com.visionmapping.service.report.ReportLists.Item;
import com.visionmapping.service.report.ReportRules.Health;
import com.visionmapping.service.report.ReportText.Key;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;
import org.springframework.web.util.HtmlUtils;

/**
 * V125 (FR-125-30): the Management Report as one web page that opens without a connection. It has the same model, sentences
 * and sections as the PDF (BR-125-1). It holds no script and loads nothing: its own policy forbids both. Every text from the
 * plan goes through {@link #escape}, so a title can never become markup (NFR-125-06).
 */
public final class ManagementReportHtmlWriter {

    private static final String POLICY = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";

    /** The colours are the light ones of the app (frontend/src/design/tokens.ts). */
    private static final String STYLE = """
            :root{color-scheme:light}
            *{box-sizing:border-box}
            body{margin:0;background:#f6f8fc;color:#19263e;font:16px/1.5 Inter,"Segoe UI",Roboto,"Noto Sans Khmer","Khmer OS","Khmer Sangam MN",\
            "Leelawadee UI",sans-serif}
            main{max-width:1040px;margin:0 auto;padding:24px 16px;display:grid;gap:16px}
            main>*{min-width:0}
            h1{margin:0;font-size:28px;line-height:1.3}
            h2{margin:0 0 8px;font-size:18px}
            h3{margin:12px 0 4px;font-size:15px}
            p{margin:0 0 4px;overflow-wrap:anywhere}
            section{background:#fff;border:1px solid #dfe5ef;border-radius:12px;padding:16px 20px}
            .lead{background:#eff3fd}.lead.RED{border-color:#c50f1f}.lead.AMBER{border-color:#b8720a}
            .lead h2{font-size:22px}
            .muted{color:#55627a;font-size:14px}
            ul{margin:0;padding:0;list-style:none}
            .points li{padding-left:16px;position:relative}.points li:before{content:"•";position:absolute;left:0}
            .numbers{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}
            .numbers strong{display:block;font-size:24px;line-height:1.3}
            .numbers span{font-size:14px}
            .late strong{color:#b4262a}
            .items li{padding:8px 0;border-top:1px solid #e8ecf4;overflow-wrap:anywhere}.items li:first-child{border-top:0}
            .items b{display:block}
            .wide{overflow-x:auto}
            table{width:100%;border-collapse:collapse;font-size:14px}
            th,td{padding:8px;border-bottom:1px solid #e8ecf4;text-align:left;vertical-align:top}
            th{color:#55627a;font-weight:600}
            .health{display:inline-block;padding:1px 10px;border-radius:999px;font-weight:600;white-space:nowrap}
            .health.GREEN{background:#dff7ed;color:#086749}.health.AMBER{background:#fff4da;color:#885009}
            .health.RED{background:#fdecec;color:#b4262a}.health.DONE{background:#eaf2ff;color:#1b55bb}
            .health.DONE_OPEN_WORK{background:#eef0f3;color:#57606a}
            .bar{display:block;width:120px;height:8px;border-radius:4px;background:#dbe3f4;overflow:hidden}
            .bar i{display:block;height:100%;background:#2855d9}
            @page{size:A4 portrait;margin:12mm}
            @media print{body{background:#fff;font-size:13px}main{padding:0;gap:10px}section{break-inside:avoid;padding:10px 14px}
            tr,li{break-inside:avoid}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
            """;

    private final ManagementReport report;
    private final ManagementReportResponse summary;
    private final ReportText text;
    private final ReportExtras extras;
    private final StringBuilder page = new StringBuilder(16_384);

    private ManagementReportHtmlWriter(ManagementReport report, ManagementReportResponse summary, ReportText text, ReportExtras extras) {
        this.report = report;
        this.summary = summary;
        this.text = text;
        this.extras = extras;
    }

    public static byte[] write(ManagementReport report, ManagementReportResponse summary, ReportText text, ReportExtras extras, Cover cover) {
        return new ManagementReportHtmlWriter(report, summary, text, extras).page(cover).getBytes(StandardCharsets.UTF_8);
    }

    private String page(Cover cover) {
        page.append("<!doctype html>\n<html lang=\"").append(text.isKhmer() ? "km" : "en").append("\">\n<head>\n<meta charset=\"utf-8\">\n")
                .append("<meta http-equiv=\"Content-Security-Policy\" content=\"").append(POLICY).append("\">\n")
                .append("<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n")
                .append("<title>").append(escape(cover.name())).append("</title>\n<style>\n").append(STYLE).append("</style>\n</head>\n<body>\n<main>\n");
        cover(cover);
        // The order of the PDF (V50 FR-50-16), with the figures right after the summary, as on the page.
        executiveSummary();
        if (extras.includes(ReportSection.COMMENTARY) && extras.hasCommentary()) {
            commentary();
        }
        if (extras.includes(ReportSection.CHANGES) && summary.comparison() != null) {
            changes(summary.comparison());
        }
        figures();
        if (extras.includes(ReportSection.GOAL_HEALTH)) {
            goals();
        }
        if (extras.includes(ReportSection.SUMMARY)) {
            breakdown();
        }
        if (extras.includes(ReportSection.BLOCKERS)) {
            list(Key.SLIDE_BLOCKERS, ReportLists.blockers(report, text), Key.NO_BLOCKERS);
        }
        if (extras.includes(ReportSection.DETAILS)) {
            list(Key.SLIDE_OVERDUE, ReportLists.overdue(report, text), Key.NO_OVERDUE);
        }
        if (extras.includes(ReportSection.NEXT_ACTIONS)) {
            list(Key.SLIDE_NEXT, ReportLists.nextActions(report, summary, text), Key.NO_NEXT_ACTIONS);
        }
        if (extras.includes(ReportSection.SUPPORT)) {
            support();
        }
        paragraph("muted", cover.status());
        return page.append("</main>\n</body>\n</html>\n").toString();
    }

    // ---------- sections ----------

    private void cover(Cover cover) {
        page.append("<header>\n<h1>").append(escape(cover.name())).append("</h1>\n");
        if (!cover.name().equals(text.get(Key.TITLE))) {
            paragraph(null, text.get(Key.TITLE));
        }
        paragraph("muted", text.asOfLine(report));
        ManagementReportResponse.Comparison comparison = summary.comparison();
        if (comparison != null) {
            paragraph("muted", text.format(Key.COMPARED_WITH, comparison.name(), comparison.code(), text.date(comparison.asOf())));
        }
        paragraph("muted", cover.status());
        page.append("</header>\n");
    }

    private void executiveSummary() {
        Map<String, Long> health = summary.headline().goalsByHealth();
        String worst = count(health, Health.RED) > 0 ? " RED" : count(health, Health.AMBER) > 0 ? " AMBER" : "";
        page.append("<section class=\"lead").append(worst).append("\">\n");
        paragraph("muted", text.get(Key.SLIDE_SUMMARY));
        page.append("<h2>").append(escape(ExecutiveSummary.headline(health, text))).append("</h2>\n");
        ExecutiveSummary.sentences(report, summary, text).stream().skip(1).forEach(sentence -> paragraph(null, sentence));
        page.append("</section>\n");
    }

    private void commentary() {
        open(Key.COMMENTARY_SHEET);
        words(Key.HIGHLIGHTS, extras.highlights());
        words(Key.RISKS, extras.risks());
        words(Key.DECISIONS_NEEDED, extras.nothingNeeded() ? text.get(Key.NOTHING_NEEDED) : extras.decisionsNeeded());
        words(Key.NEXT_FOCUS, extras.nextFocus());
        List<List<String>> notes = new ArrayList<>();
        for (GoalHealthRow goal : summary.goals()) {
            String note = extras.goalNotes().get(goal.goalId());
            if (!ReportRules.blank(note)) {
                notes.add(List.of(escape(goal.goalTitle()), escape(note.strip())));
            }
        }
        if (!notes.isEmpty()) {
            subheading(text.get(Key.GOAL_NOTES));
            table(Key.GOAL_NOTES, List.of(text.get(Key.GOAL), text.get(Key.NOTE)), notes);
        }
        close();
    }

    private void words(Key heading, String body) {
        if (body.isEmpty()) {
            return;
        }
        subheading(text.get(heading));
        points(ReportLists.lines(body));
    }

    private void changes(ManagementReportResponse.Comparison comparison) {
        open(Key.SLIDE_CHANGES);
        List<Item> items = ReportLists.changes(comparison, text);
        if (items.isEmpty()) {
            paragraph(null, text.get(Key.NO_CHANGES));
        }
        items(items, comparison.totalChanges());
        if (!comparison.removed().isEmpty()) {
            subheading(text.get(Key.NO_LONGER_IN_REPORT));
            points(comparison.removed().stream().map(goal -> {
                String reason = text.removedReason(goal.reason());
                return reason.isEmpty() ? goal.title() : goal.title() + " · " + reason;
            }).toList());
        }
        close();
    }

    /** Always included: the headline figures with their change, when compared, and the period figures. */
    private void figures() {
        ManagementReportResponse.Headline headline = summary.headline();
        ManagementReportResponse.HeadlineChange change = summary.comparison() == null ? null : summary.comparison().headline();
        open(Key.HEADLINE);
        page.append("<ul class=\"numbers\">\n");
        number(Key.OVERALL_PROGRESS, headline.overallProgress().stripTrailingZeros().toPlainString(), false,
                change == null ? null : ReportText.signed(change.overallProgress()));
        number(Key.TOTAL_TASKS, headline.totalTasks(), false, change == null ? null : ReportText.signed(change.totalTasks()));
        number(Key.COMPLETED_TASKS, headline.completedTasks(), false, change == null ? null : ReportText.signed(change.completedTasks()));
        number(Key.OVERDUE_TASKS, headline.overdueTasks(), headline.overdueTasks() > 0,
                change == null ? null : ReportText.signed(change.overdueTasks()));
        number(Key.BLOCKED_TASKS, headline.blockedTasks(), headline.blockedTasks() > 0,
                change == null ? null : ReportText.signed(change.blockedTasks()));
        number(Key.OPEN_BLOCKERS, headline.openBlockers(), false, change == null ? null : ReportText.signed(change.openBlockers()));
        number(Key.DUE_SOON, headline.dueSoonTasks(), false, change == null ? null : ReportText.signed(change.dueSoonTasks()));
        page.append("</ul>\n");

        ManagementReport.PeriodFigures period = report.periodFigures();
        subheading(text.format(Key.THIS_PERIOD, text.periodDates(report.period())));
        page.append("<ul class=\"numbers\">\n");
        number(Key.PERIOD_TASKS_COMPLETED, period.tasksCompleted(), false, null);
        number(Key.PERIOD_PROGRESS_GAINED, period.progressGained().toPlainString(), false, null);
        number(Key.PERIOD_BLOCKERS_OPENED, period.blockersOpened(), false, null);
        number(Key.PERIOD_BLOCKERS_CLOSED, period.blockersClosed(), false, null);
        number(Key.PERIOD_BECAME_OVERDUE, period.tasksBecameOverdue(), false, null);
        page.append("</ul>\n");
        close();
    }

    private void number(Key label, Object value, boolean late, @Nullable String change) {
        page.append(late ? "<li class=\"late\">" : "<li>").append("<span>").append(escape(text.get(label))).append("</span><strong>")
                .append(escape(value.toString())).append("</strong>");
        if (change != null) {
            page.append("<span class=\"muted\">")
                    .append(escape(text.format(Key.CHANGE_SINCE, summary.comparison().code()) + ": " + change)).append("</span>");
        }
        page.append("</li>\n");
    }

    /** One row per goal: its health in words on its colour, progress as a bar and a number, target date, reasons and change. */
    private void goals() {
        open(Key.SLIDE_PROGRESS);
        if (summary.goals().isEmpty()) {
            paragraph(null, text.get(Key.NO_GOALS));
            close();
            return;
        }
        ManagementReportResponse.Comparison comparison = summary.comparison();
        List<String> headers = new ArrayList<>(List.of(text.get(Key.GOAL), text.get(Key.HEALTH), text.get(Key.PROGRESS),
                text.get(Key.TARGET_DATE), text.get(Key.WHY)));
        if (comparison != null) {
            headers.add(text.get(Key.CHANGE));
        }
        List<List<String>> rows = new ArrayList<>();
        for (GoalHealthRow goal : summary.goals()) {
            Health health = Health.valueOf(goal.health());
            long progress = Math.round(Math.max(0, Math.min(100, goal.progress().doubleValue())));
            List<String> row = new ArrayList<>(List.of(
                    escape(goal.goalTitle()),
                    "<span class=\"health " + health.name() + "\">" + escape(text.health(health)) + "</span>",
                    "<span class=\"bar\"><i style=\"width:" + progress + "%\"></i></span>" + progress + "%",
                    goal.targetDate() == null ? "—" : escape(text.date(goal.targetDate())),
                    escape(text.reasons(goal.reasons(), "; "))));
            if (comparison != null) {
                row.add(escape(text.goalChange(comparison.goal(goal.goalId()), goal)));
            }
            rows.add(row);
        }
        table(Key.SLIDE_PROGRESS, headers, rows);
        close();
    }

    /** SUMMARY: goals by health and open tasks by priority. */
    private void breakdown() {
        open(Key.GOAL_HEALTH);
        List<List<String>> health = new ArrayList<>();
        for (Health value : Health.values()) {
            health.add(List.of(escape(text.health(value)), String.valueOf(count(summary.headline().goalsByHealth(), value))));
        }
        table(Key.GOAL_HEALTH, List.of(text.get(Key.GOAL_HEALTH), text.get(Key.GOALS)), health);
        subheading(text.get(Key.OPEN_BY_PRIORITY));
        table(Key.OPEN_BY_PRIORITY, List.of(text.get(Key.PRIORITY), text.get(Key.ON_TRACK), text.get(Key.OVERDUE)),
                summary.openTasksByPriority().stream().map(count -> List.of(escape(text.priority(Priority.valueOf(count.priority()))),
                        String.valueOf(count.onTrack()), String.valueOf(count.overdue()))).toList());
        close();
    }

    /** SUPPORT: the participant's own words first (when commentary is included), then the rule-based list. */
    private void support() {
        List<Item> items = ReportLists.support(report, text);
        String own = !extras.includes(ReportSection.COMMENTARY) ? ""
                : extras.nothingNeeded() ? text.get(Key.NOTHING_NEEDED) : extras.decisionsNeeded();
        if (items.isEmpty() && own.isEmpty()) {
            return;
        }
        open(Key.SLIDE_SUPPORT);
        words(Key.YOUR_WORDS, own);
        items(items, items.size());
        close();
    }

    private void list(Key heading, List<Item> items, Key empty) {
        open(heading);
        if (items.isEmpty()) {
            paragraph(null, text.get(empty));
        }
        items(items, items.size());
        close();
    }

    // ---------- building blocks: each escapes the text it is given, except the cells of a table ----------

    private void open(Key heading) {
        page.append("<section>\n<h2>").append(escape(text.get(heading))).append("</h2>\n");
    }

    private void close() {
        page.append("</section>\n");
    }

    private void subheading(String value) {
        page.append("<h3>").append(escape(value)).append("</h3>\n");
    }

    private void paragraph(@Nullable String style, String value) {
        page.append(style == null ? "<p>" : "<p class=\"" + style + "\">").append(escape(value)).append("</p>\n");
    }

    private void points(List<String> lines) {
        page.append("<ul class=\"points\">\n");
        lines.forEach(line -> page.append("<li>").append(escape(line)).append("</li>\n"));
        page.append("</ul>\n");
    }

    private void items(List<Item> items, int total) {
        if (items.isEmpty()) {
            return;
        }
        page.append("<ul class=\"items\">\n");
        items.forEach(item -> page.append("<li><b>").append(escape(item.heading())).append("</b><span class=\"muted\">")
                .append(escape(item.detail())).append("</span></li>\n"));
        page.append("</ul>\n");
        if (total > items.size()) {
            paragraph("muted", text.format(Key.MORE_IN_EXCEL, total - items.size()));
        }
    }

    /** The cells are ready-made HTML: their texts are escaped by the caller. A wide table scrolls in its own frame. */
    private void table(Key name, List<String> headers, List<List<String>> rows) {
        page.append("<div class=\"wide\" role=\"region\" tabindex=\"0\" aria-label=\"").append(escape(text.get(name))).append("\"><table>\n<thead><tr>");
        headers.forEach(header -> page.append("<th scope=\"col\">").append(escape(header)).append("</th>"));
        page.append("</tr></thead>\n<tbody>\n");
        for (List<String> row : rows) {
            page.append("<tr>");
            row.forEach(cell -> page.append("<td>").append(cell).append("</td>"));
            page.append("</tr>\n");
        }
        page.append("</tbody>\n</table></div>\n");
    }

    private static long count(Map<String, Long> health, Health value) {
        return health.getOrDefault(value.name(), 0L);
    }

    private static String escape(@Nullable String value) {
        return value == null ? "" : HtmlUtils.htmlEscape(value, StandardCharsets.UTF_8.name());
    }
}
