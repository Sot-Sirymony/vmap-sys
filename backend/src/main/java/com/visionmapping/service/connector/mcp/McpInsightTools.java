package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredText;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpTool.read;

import com.fasterxml.jackson.databind.JsonNode;
import com.visionmapping.excel.ExcelService;
import com.visionmapping.service.DashboardService;
import com.visionmapping.service.GrowthAssessmentService;
import com.visionmapping.service.GrowthSummaryService;
import com.visionmapping.service.InsightService;
import com.visionmapping.service.ManagementReportService;
import com.visionmapping.service.ModuleJourneyService;
import com.visionmapping.service.PlanStatusService;
import com.visionmapping.service.ProgressMetricsService;
import com.visionmapping.service.SavedReportService;
import com.visionmapping.service.StreamlineResults;
import com.visionmapping.service.WorkStyleProfileService;
import com.visionmapping.service.WorkStyleSupportService;
import com.visionmapping.service.connector.ConnectorDownloadService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.web.FileDownloads;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import org.springframework.stereotype.Component;

/**
 * V73 phase 3 and 6 (FR-73-15 to 17, FR-73-29 to 31): the app's insight
 * pages as one read tool, and files (the Excel workbook, a saved report's
 * PDF or workbook) as one-time download links.
 */
@Component
public class McpInsightTools implements McpToolProvider {

    static final String LANGUAGE = "en";

    /** Views built partly from private reflections (setbacks, character, fears), so they need that permission. */
    static final Set<String> REFLECTION_VIEWS = Set.of("weekly_summary", "monthly_summary");

    private final McpSupport support;
    private final McpCatalog catalog;
    private final EntityLookup lookup;
    private final ExcelService excel;
    private final SavedReportService savedReports;
    private final ConnectorDownloadService downloads;
    private final Map<String, Function<JsonNode, Object>> views = new LinkedHashMap<>();

    @SuppressWarnings("java:S107")
    public McpInsightTools(McpSupport support, McpCatalog catalog, EntityLookup lookup, ExcelService excel,
                           SavedReportService savedReports, ConnectorDownloadService downloads, Insights insights,
                           McpDayTools day) {
        this.support = support;
        this.catalog = catalog;
        this.lookup = lookup;
        this.excel = excel;
        this.savedReports = savedReports;
        this.downloads = downloads;
        views.put("catch_up", day::catchUp);
        views.put("dashboard", args -> insights.dashboard().buildDashboardSummary(null, optionalDate(args, "from"),
                optionalDate(args, "to")));
        views.put("progress", args -> insights.metrics().metricsFor(
                Objects.requireNonNullElse(optionalDate(args, "date"), support.today())));
        views.put("insights", args -> insights.insights().searchInsights(optionalText(args, "query")));
        views.put("streamline_results", args -> insights.streamline().mine());
        views.put("management_report", args -> insights.report().summary(new ManagementReportService.ReportScope(null, null,
                optionalText(args, "period"), optionalDate(args, "from"), optionalDate(args, "to"))));
        views.put("work_style", args -> insights.workStyle().getMyProfile());
        views.put("partner_balance", args -> insights.workStyleSupport().partnerBalance());
        views.put("weekly_summary", args -> insights.growth().weekly(optionalDate(args, "date")));
        views.put("monthly_summary", args -> insights.growth().monthly(optionalText(args, "month")));
        views.put("growth_dashboard", args -> insights.growth().dashboard());
        views.put("plan_status", args -> insights.planStatus().summaries());
        views.put("profile_assessment", args -> insights.assessment().profile());
        views.put("chain_full_check", args -> insights.assessment().fullCheck());
        views.put("chain_plans", args -> insights.assessment().plans());
        views.put("learning_journey", args -> insights.journey().journey(LANGUAGE));
        views.put("next_module", args -> insights.journey().next(LANGUAGE));
    }

    /** The insight services, grouped so the tool group stays small. */
    @Component
    @SuppressWarnings("java:S107")
    public record Insights(DashboardService dashboard, ProgressMetricsService metrics, InsightService insights,
                           StreamlineResults streamline, ManagementReportService report, WorkStyleProfileService workStyle,
                           WorkStyleSupportService workStyleSupport, GrowthSummaryService growth, PlanStatusService planStatus,
                           GrowthAssessmentService assessment, ModuleJourneyService journey) {
    }

    @Override
    public int order() {
        return 55;
    }

    @Override
    public List<McpTool> tools() {
        return List.of(
                read("get_insight", "Get an insight view",
                        "Reads one of the app's summary views: catch_up (what fell behind: late and stuck items, "
                                + "reviews and follow-ups due, each with the tool that moves it on), dashboard, progress, insights, streamline_results, "
                                + "management_report, work_style, partner_balance, weekly_summary, monthly_summary, "
                                + "growth_dashboard, plan_status, profile_assessment, chain_full_check, chain_plans, "
                                + "learning_journey or next_module. weekly_summary and monthly_summary draw on private "
                                + "reflections and need the reflections permission.",
                        schema(Map.of("view", enumProp("Which view.", List.copyOf(views.keySet())),
                                "date", prop("string", "Optional day for progress or weekly_summary, " + McpCoreTools.DATE),
                                "from", prop("string", "Optional start for dashboard or management_report, " + McpCoreTools.DATE),
                                "to", prop("string", "Optional end for dashboard or management_report, " + McpCoreTools.DATE),
                                "period", prop("string", "Optional period for management_report, such as THIS_MONTH."),
                                "month", prop("string", "Optional month for monthly_summary, YYYY-MM."),
                                "query", prop("string", "Optional words to search insights for.")), List.of("view")),
                        this::insight),
                read("export_file", "Get a file",
                        "Makes a file and answers a one-time download link that works for 10 minutes: what workbook "
                                + "(the whole plan as Excel) or report (a saved report as pdf or excel). Give the user the "
                                + "link; do not open it yourself.",
                        schema(Map.of("what", enumProp("Which file.", List.of("workbook", "report")),
                                "report", prop("string", "For a report: the saved report's code or id."),
                                "format", enumProp("For a report: pdf (default) or excel.", List.of("pdf", "excel"))),
                                List.of("what")),
                        this::exportFile));
    }

    private Object insight(JsonNode args) {
        String view = requiredText(args, "view").strip().toLowerCase(Locale.ROOT);
        Function<JsonNode, Object> build = views.get(view);
        if (build == null) {
            throw new McpToolException("Unknown view " + view + ". Choose one of: " + String.join(", ", views.keySet()) + ".");
        }
        if (REFLECTION_VIEWS.contains(view)) {
            catalog.requireAccess(catalog.kind("daily_log"), false);
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("view", view);
        answer.put("data", build.apply(args));
        return answer;
    }

    private Object exportFile(JsonNode args) {
        String what = requiredText(args, "what").strip().toLowerCase(Locale.ROOT);
        Long userId = lookup.currentUser().getId();
        ConnectorDownloadService.Link link;
        if ("workbook".equals(what)) {
            link = downloads.offer(userId, "vision-mapping-export-" + support.today() + ".xlsx", FileDownloads.XLSX,
                    excel.exportWorkbook());
        } else if ("report".equals(what)) {
            McpCatalogKind kind = catalog.kind("saved_report");
            Long id = catalog.recordId(kind, requiredText(args, "report"));
            boolean asExcel = "excel".equalsIgnoreCase(optionalText(args, "format"));
            ManagementReportService.ReportFile file = asExcel ? savedReports.excel(id, LANGUAGE) : savedReports.pdf(id, LANGUAGE, null);
            link = downloads.offer(userId, file.fileName(), asExcel ? FileDownloads.XLSX : FileDownloads.PDF, file.content());
        } else {
            throw new McpToolException("what must be workbook or report.");
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("download_url", link.url());
        answer.put("file_name", link.fileName());
        answer.put("expires_at", link.expiresAt().toString());
        answer.put("note", "The link works once, for 10 minutes. Give it to the user as it is.");
        return answer;
    }
}
