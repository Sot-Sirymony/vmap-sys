package com.visionmapping.excel;

import static com.visionmapping.excel.WorkbookSchema.CODE;
import static com.visionmapping.excel.WorkbookSchema.DREAMS;
import static com.visionmapping.excel.WorkbookSchema.GOALS;
import static com.visionmapping.excel.WorkbookSchema.HELPERS;
import static com.visionmapping.excel.WorkbookSchema.NOT_PLACED;
import static com.visionmapping.excel.WorkbookSchema.OBSTACLES;
import static com.visionmapping.excel.WorkbookSchema.OBSTACLE_HELPERS;
import static com.visionmapping.excel.WorkbookSchema.PLACED_ON;
import static com.visionmapping.excel.WorkbookSchema.PLACED_ON_COLUMN;
import static com.visionmapping.excel.WorkbookSchema.PRIORITY;
import static com.visionmapping.excel.WorkbookSchema.START_DATE;
import static com.visionmapping.excel.WorkbookSchema.STATUS;
import static com.visionmapping.excel.WorkbookSchema.STEPS;
import static com.visionmapping.excel.WorkbookSchema.TASKS;
import static com.visionmapping.excel.WorkbookSchema.TITLE;
import static com.visionmapping.excel.WorkbookSchema.TYPE;
import static com.visionmapping.excel.WorkbookSchema.VISION_AREAS;

import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.dto.response.DashboardSummaryResponse;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.ExcelImportCheckResponse;
import com.visionmapping.dto.response.ExcelImportSummaryResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.ImportRemark;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.dto.response.ProgressLogResponse;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.dto.response.StepCostResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionAreaResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.ObstaclePlacement;
import com.visionmapping.security.audit.SecurityAudit;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.service.CommunicationMessageService;
import com.visionmapping.service.DashboardService;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.ProgressLogService;
import com.visionmapping.service.ReviewService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionAreaService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.RequestRateLimiter;
import com.visionmapping.util.SheetColumns;
import com.visionmapping.util.UserScope;
import jakarta.validation.Validator;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.SecureRandom;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.openxml4j.util.ZipSecureFile;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.ConditionalFormattingRule;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.PatternFormatting;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.SheetConditionalFormatting;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.ss.util.CellReference;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@Service
@RequiredArgsConstructor
public class ExcelService {

    /** V10 (SEC-08-02): limits on what an import may contain. */
    static final int MAX_SHEETS = 30;
    static final int MAX_ROWS_PER_SHEET = 5_000;
    /** Largest single part of the .xlsx once unzipped; a zip bomb is refused before it fills the heap. */
    static final long MAX_UNZIPPED_ENTRY_BYTES = 50L * 1024 * 1024;
    /** Characters that make a spreadsheet treat a typed value as a formula (SEC-05-04). */
    private static final String FORMULA_TRIGGERS = "=+-@\t\r";

    static {
        // POI checks every zip entry as it is read: one that inflates more than
        // 100 times (ratio 0.01) or past the size limit stops the read.
        ZipSecureFile.setMinInflateRatio(0.01);
        ZipSecureFile.setMaxEntrySize(MAX_UNZIPPED_ENTRY_BYTES);
    }

    private static final SecureRandom BACKUP_NAMES = new SecureRandom();

    private static final List<String> REQUIRED_SHEETS = List.of(
            "Dashboard",
            VISION_AREAS,
            DREAMS,
            GOALS,
            STEPS,
            TASKS,
            "Partners",
            "Communication",
            "Reviews",
            "Obstacles",
            "Progress Logs",
            "Instructions"
    );

    // Where pre-import snapshots land (BRD C-7). Not final so Lombok's
    // required-args constructor keeps covering only the service dependencies.
    @Value("${app.excel.backup-dir:data/backup}")
    private String backupDirectory;

    private final DashboardService dashboardService;
    private final RequestRateLimiter rateLimiter;
    private final UserScope userScope;
    private final ProgressLogService progressLogService;
    private final ReviewService reviewService;
    private final ObstacleService obstacleService;
    private final CommunicationMessageService communicationMessageService;
    private final PartnerService partnerService;
    private final TaskItemService taskItemService;
    private final VisionStepService visionStepService;
    private final GoalService goalService;
    private final DreamService dreamService;
    private final VisionAreaService visionAreaService;
    private final com.visionmapping.service.StreamlineReviewService streamlineReviewService;
    private final com.visionmapping.service.StreamlineGroundViews streamlineGroundViews;
    private final com.visionmapping.service.HelperService helperService;
    private final com.visionmapping.service.money.DreamMoneyService dreamMoneyService;
    private final com.visionmapping.service.FollowUpService followUpService;
    private final com.visionmapping.service.GrowthExportService growthExportService;
    private final Validator validator;
    private final ImportServices importServices;
    private final ImportUndoService importUndoService;

    /** V42 (D-42-11): "TASK:12" or "STEP:7" → "Message: Ask Dr Lim for the dataset". The newest action wins. */
    private java.util.Map<String, String> followUpSources() {
        java.util.Map<String, String> sources = new java.util.HashMap<>();
        for (com.visionmapping.dto.response.FollowUpResponse row : followUpService.all()) {
            String kind = switch (row.sourceType()) {
                case OBSTACLE -> "Obstacle";
                case OBSTACLE_HELPER -> "Helper";
                case PARTNER -> "Partner";
                case MESSAGE -> "Message";
                case CONTACT_POINT -> "Agreed point";
                case REVIEW -> "Review";
            };
            sources.putIfAbsent(row.kind() + ":" + row.recordId(), kind + ": " + row.sourceLabel());
        }
        return sources;
    }

    /** V108 (FR-108-35): the days a review is about, "2026-12-21 to 2026-12-27", as the app shows them. */
    static String timeReviewed(ReviewResponse review) {
        LocalDate day = review.reviewDate().toLocalDate();
        LocalDate start = switch (review.reviewType()) {
            case DAILY -> day;
            case WEEKLY -> review.weekStart() == null ? day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)) : review.weekStart();
            case MONTHLY -> day.withDayOfMonth(1);
            case QUARTERLY -> day.with(day.getMonth().firstMonthOfQuarter()).withDayOfMonth(1);
        };
        LocalDate end = switch (review.reviewType()) {
            case DAILY -> start;
            case WEEKLY -> start.plusDays(6);
            case MONTHLY -> start.plusMonths(1).minusDays(1);
            case QUARTERLY -> start.plusMonths(3).minusDays(1);
        };
        return start.equals(end) ? start.toString() : start + " to " + end;
    }

    /** One line for each of the three things, with its state today: "T-004 Search PubMed (COMPLETED)". */
    private static String topThree(ReviewResponse review) {
        return review.topItems().stream()
                .map(item -> item.code() + " " + item.title() + " (" + (item.archived() ? "ARCHIVED" : item.status()) + ")")
                .collect(java.util.stream.Collectors.joining("\n"));
    }

    @SecurityAudit(value = SecurityEventType.EXCEL_EXPORTED)
    public byte[] exportWorkbook() {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            CellStyle headerStyle = headerStyle(workbook);

            DashboardSummaryResponse dashboard = dashboardService.buildDashboardSummary();
            writeRows(workbook, "Dashboard", List.of("Metric", "Value"), List.of(
                    List.of("Total Vision Areas", dashboard.totalVisionAreas()),
                    List.of("Active Dreams", dashboard.activeDreams()),
                    List.of("Active Goals", dashboard.activeGoals()),
                    List.of("Active Tasks", dashboard.activeTasks()),
                    List.of("Completed Tasks", dashboard.completedTasks()),
                    List.of("Overdue Tasks", dashboard.overdueTasks()),
                    List.of("Blocked Tasks", dashboard.blockedTasks()),
                    List.of("Average Progress", dashboard.averageProgress()),
                    List.of("Tasks Due This Week", dashboard.tasksDueThisWeek())
            ), headerStyle);

            writeRows(workbook, VISION_AREAS, List.of("ID", CODE, "Name", "Description", PRIORITY, STATUS),
                    visionAreaService.listVisionAreas(ArchiveFilter.ACTIVE_ONLY).stream()
                            .map(item -> List.of(item.id(), item.code(), item.name(), value(item.description()), item.priority(), item.status()))
                            .toList(), headerStyle);

            List<DreamResponse> dreams = dreamService.listDreams(ArchiveFilter.ACTIVE_ONLY);
            List<GoalResponse> goals = goalService.listGoals(ArchiveFilter.ACTIVE_ONLY);
            List<VisionStepResponse> steps = visionStepService.listSteps(ArchiveFilter.ACTIVE_ONLY);
            List<TaskItemResponse> tasks = taskItemService.listTasks(ArchiveFilter.ACTIVE_ONLY);
            java.util.Map<Long, StepCostResponse> costs = dreamMoneyService.stepsForExport(userScope.currentUser().getId()).stream()
                    .collect(java.util.stream.Collectors.toMap(StepCostResponse::stepId, java.util.function.Function.identity()));
            // V42 (D-42-11): what each follow-up task or step acts on. Read-only; import ignores it.
            java.util.Map<String, String> sources = followUpSources();

            // V72.1 (FR-72.1-37): "Start Date" is added last, so older workbooks keep their column positions.
            writeRows(workbook, DREAMS, List.of("ID", CODE, "Vision Area ID", TITLE, "Why Important", "Success Definition", TYPE, PRIORITY, "Target Date", STATUS, START_DATE),
                    dreams.stream()
                            .map(item -> List.of(item.id(), item.code(), item.visionAreaId(), item.title(), value(item.whyImportant()), value(item.successDefinition()), item.dreamType(), item.priority(), value(item.targetDate()), item.status(), value(item.startDate())))
                            .toList(), headerStyle);

            writeRows(workbook, GOALS, List.of("ID", CODE, "Dream ID", TITLE, "Success Criteria", PRIORITY, "Target Date", STATUS, "Progress", START_DATE),
                    goals.stream()
                            .map(item -> List.of(item.id(), item.code(), item.dreamId(), item.title(), value(item.successCriteria()), item.priority(), value(item.targetDate()), item.status(), item.progressPercent(), value(item.startDate())))
                            .toList(), headerStyle);

            writeRows(workbook, STEPS, List.of("ID", CODE, "Goal ID", TITLE, "Sequence", "Complex", PRIORITY, "Target Date", STATUS, "Progress", "Owner", "Source", START_DATE,
                            // V134 (FR-134-32): the owner's own amounts, last, so older workbooks keep their column positions.
                            "Estimated Cost", "Paid Cost", "Currency", "Paid On"),
                    steps.stream()
                            .map(item -> withCost(List.of(item.id(), item.code(), item.goalId(), item.title(), item.sequenceNumber(), item.complex(), item.priority(), value(item.targetDate()), item.status(), item.progressPercent(), value(item.owner()), sources.getOrDefault("STEP:" + item.id(), ""), value(item.startDate())), costs.get(item.id())))
                            .toList(), headerStyle);

            // V27 SR-FR-16: "Started" and "Cycle Days" are added last, so older workbooks keep their column positions. Import ignores them.
            writeRows(workbook, TASKS, List.of("ID", CODE, "Step ID", TITLE, "Owner", PRIORITY, "Start Date", "Due Date", STATUS, "Progress", "Blocker", "Next Action", "Energy", "Started", "Cycle Days", "Source", "Planned Week"),
                    tasks.stream()
                            .map(item -> List.of(item.id(), item.code(), item.stepId(), item.title(), item.owner(), item.priority(), value(item.startDate()), item.dueDate(), item.status(), item.progressPercent(), value(item.blockerReason()), value(item.nextAction()), value(item.energyDemand()), value(item.startedAt()), value(item.cycleTimeDays()), sources.getOrDefault("TASK:" + item.id(), ""), value(item.plannedWeek())))
                            .toList(), headerStyle);

            // V16 (TL-FR-49): the same plan as weeks, for reading and printing in Excel. Not imported.
            TimelineSheet.write(workbook, headerStyle, TimelineSheet.lines(dreams, goals, steps, tasks));

            writeRows(workbook, "Partners", List.of("ID", CODE, "Name", "Role", "Organization", "Email", "Support Type", "Offer Type", STATUS, "Notes"),
                    partnerService.listPartners(Pageable.unpaged(), ArchiveFilter.ACTIVE_ONLY, null).stream()
                            .map(item -> List.of(item.id(), item.code(), item.name(), value(item.role()), value(item.organization()), value(item.email()), item.supportType(), value(item.offerType()), item.status(), value(item.notes())))
                            .toList(), headerStyle);

            writeRows(workbook, "Communication", List.of("ID", "Partner ID", "Audience", "Purpose", "Subject", "Request", "Message", STATUS, "Follow Up"),
                    communicationMessageService.listCommunicationMessages(Pageable.unpaged(), ArchiveFilter.ACTIVE_ONLY, null).stream()
                            .map(item -> List.of(item.id(), value(item.partnerId()), value(item.audience()), value(item.purpose()), value(item.subject()), value(item.request()), value(item.messageBody()), item.status(), value(item.followUpDate())))
                            .toList(), headerStyle);

            writeRows(workbook, "Reviews", List.of("ID", TYPE, "Date", "Vision Area ID", "Dream ID", "Summary", "Next Actions",
                            // V108 (FR-108-35): added last, so older workbooks keep their column positions.
                            "Time Reviewed", "What Moved", "What Is Stuck", "Lessons", "Top 3", "Next Week's Focus"),
                    reviewService.listReviews(ArchiveFilter.ACTIVE_ONLY).stream()
                            // V81 (NFR-81-06): an unfinished review is not exported until it is finished.
                            .filter(item -> !item.draft())
                            .map(item -> List.of(item.id(), item.reviewType(), item.reviewDate(), value(item.relatedVisionAreaId()), value(item.relatedDreamId()), value(item.summary()), value(item.nextActions()),
                                    timeReviewed(item), value(item.completedTasks()), value(item.blockedTasks()), value(item.lessonsLearned()), topThree(item), value(item.nextWeekFocus())))
                            .toList(), headerStyle);

            // V17 BL-FR-40: "Placed on" is added last, so older workbooks keep their
            // column positions and still import. Import ignores it.
            List<ObstacleResponse> obstacles = obstacleService.listObstacles(ArchiveFilter.ACTIVE_ONLY);
            writeRows(workbook, OBSTACLES, List.of("ID", "Dream ID", "Goal ID", "Step ID", "Task ID", TITLE, TYPE, "Severity", STATUS, "Solution", PLACED_ON),
                    obstacles.stream()
                            .map(item -> List.of(item.id(), value(item.relatedDreamId()), value(item.relatedGoalId()), value(item.relatedStepId()), value(item.relatedTaskId()), item.title(), item.obstacleType(), item.severity(), item.status(), value(item.solution()), placedOn(item.placement())))
                            .toList(), headerStyle);
            highlightText(workbook.getSheet(OBSTACLES), PLACED_ON_COLUMN, NOT_PLACED, IndexedColors.LIGHT_ORANGE);

            // V38 (OH-FR-12): the helpers, and which obstacle each one helps.
            writeRows(workbook, HELPERS, List.of("ID", CODE, "Category", "Kind", "Name", "Details", "Link", "Partner ID", "Reference Code"),
                    helperService.listActiveHelpers().stream()
                            .map(item -> List.of(item.id(), item.code(), item.category(), item.kind(), item.name(), value(item.details()), value(item.linkUrl()), value(item.partnerId()), value(item.referenceCode())))
                            .toList(), headerStyle);
            writeRows(workbook, OBSTACLE_HELPERS, List.of("Obstacle ID", "Helper ID", "Help Status", "Note"),
                    obstacles.stream()
                            .flatMap(obstacle -> obstacle.helpers().stream()
                                    .map(link -> List.<Object>of(obstacle.id(), link.helperId(), link.helpStatus(), value(link.note()))))
                            .toList(), headerStyle);

            writeRows(workbook, "Progress Logs", List.of("ID", "Task ID", "Before", "After", "Note", "Logged At"),
                    progressLogService.listProgressLogs().stream()
                            .map(item -> List.of(item.id(), item.relatedTaskId(), item.progressPercentBefore(), item.progressPercentAfter(), value(item.note()), item.loggedAt()))
                            .toList(), headerStyle);

            // V27 SR-FR-16: the Streamline reviews, one row per step or task. Not imported.
            writeRows(workbook, "Streamline", List.of("Review", "Goal or Step", "Review Status", CODE, TITLE, "Asked For By", "Verdict",
                            "Decision", "Simplified", "Speed-up", "Automation", "Cut At", "Brought Back At",
                            // V45 (FR-45-13): where the review started, an unnamed owner, and the 90-day outcome.
                            "Started From", "Owner Unnamed", "Result at 90 Days",
                            // V82 (FR-82-25): Boil it down.
                            "Real Goal", "New Options"),
                    streamlineReviewService.exportRows(), headerStyle);
            writeRows(workbook, "Streamline Beliefs", List.of("Review", "Belief", "Basis", "Limit Source", "Linked Item"),
                    streamlineGroundViews.exportBeliefRows(), headerStyle);

            writeGrowthSheets(workbook, headerStyle);

            writeRows(workbook, "Instructions", List.of("Topic", "Instruction"), List.of(
                    List.of("Import", "Use this workbook as a clean template. Keep required sheet names and header rows. A new row may leave ID empty; its children then name it by its Code (for example G-002)."),
                    List.of("Export", "Export creates a new workbook and does not overwrite the original workbook."),
                    List.of(STATUS, "Use application values such as ACTIVE, IN_PROGRESS, BLOCKED, COMPLETED, and ARCHIVED."),
                    List.of(PRIORITY, "Use LOW, MEDIUM, HIGH, or CRITICAL."),
                    List.of("What is imported", "Import reads Vision Areas, Dreams, Goals, Steps, Tasks, Obstacles, Helpers and Obstacle Helpers. Dashboard, Timeline, Partners, Communication, Reviews, Progress Logs and Streamline are exported for reading only."),
                    List.of("Dropdowns", "Priority, Status, Type, Severity, Complex, Energy, Support Type, Offer Type, Category, Kind and Help Status cells have a list to choose from, for the first " + ExportDropdowns.ROWS + " rows."),
                    List.of(OBSTACLES, "Put each blocker on a step (Step ID) or a task (Task ID). Its goal and dream are worked out from that. A row with only a Dream ID or Goal ID is imported as \"Not placed\" so you can choose its step in the app. \"Placed on\" is filled by the export and ignored by import."),
                    List.of(HELPERS, "The people and resources that help with obstacles. Category is the obstacle type the helper fits. Partner ID is filled by the export and ignored by import, because partners are not imported. Reference Code is optional: your own short code for the helper, such as U01."),
                    List.of(OBSTACLE_HELPERS, "One row per helper on an obstacle. Name the obstacle by its ID on the Obstacles sheet, and the helper by its ID or Code on the Helpers sheet. An obstacle can have at most 10 helpers."),
                    List.of("Streamline", "A read-only record of your Streamline reviews: what you questioned, cut, simplified, sped up and automated. Import ignores this sheet."),
                    List.of("Streamline Beliefs", "What you believed in the Boil it down stage of each review: Checked, Inherited or Not sure, and where a limit comes from. Read only; import ignores this sheet."),
                    List.of(TimelineSheet.NAME, "A read-only picture of the plan by week. Shaded weeks follow the Start and End dates; the current week is marked. Import ignores this sheet."),
                    List.of("Personal growth", "Daily Log, Verses, Profile Assessments, Chain Checks, Chain Plans, Goal Gaps, Setbacks, Criticism Log, Character Log, Relationship Log and Passion Checks hold every record, archived ones included. They are for reading only; import ignores them.")
            ), headerStyle);

            ExportDropdowns.addAll(workbook);

            workbook.write(output);
            return output.toByteArray();
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to export Excel workbook.", exception);
        }
    }

    /**
     * V108 (FR-110-06, FR-108-31): what an import of this file would do. Reads
     * the file and the plan, changes nothing and makes no copy.
     */
    @Transactional(readOnly = true)
    public ExcelImportCheckResponse checkWorkbook(MultipartFile file) {
        rateLimiter.check(RequestRateLimiter.Action.EXCEL_CHECK, "user:" + userScope.currentUser().getId());
        ImportRemark refusal = refusal(file);
        if (refusal != null) {
            ExcelImportCheckResponse.Outcome nothing = new ExcelImportCheckResponse.Outcome(0, 0, 0, Map.of(), Map.of(), List.of(refusal), List.of());
            return new ExcelImportCheckResponse(nothing, nothing);
        }
        try (Workbook workbook = open(file)) {
            return new ExcelImportCheckResponse(read(workbook, ExistingRows.LEAVE_OUT).outcome(), read(workbook, ExistingRows.ADD).outcome());
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    /**
     * Reads a Vision Mapping export workbook and recreates its Vision Area →
     * Dream → Goal → Step → Task hierarchy for the current user. Runs in one
     * transaction so a broken hierarchy is never half-imported: any row whose
     * required fields are invalid, or whose parent was itself skipped, is
     * skipped with a reported reason rather than aborting the whole import.
     * V17 BL-FR-41 also imports the Obstacles sheet. The other sheets
     * (Partners, Reviews, and so on) are not imported yet.
     *
     * <p>V10 (SEC-06-02): each import parses a whole workbook, so it is limited
     * per account. V33 (D-33-11) moved this check here from the controller.
     */
    @Transactional
    @SecurityAudit(value = SecurityEventType.EXCEL_IMPORTED)
    public ExcelImportSummaryResponse importWorkbookLimited(MultipartFile file, ExistingRows existingRows) {
        rateLimiter.check(RequestRateLimiter.Action.EXCEL_IMPORT, "user:" + userScope.currentUser().getId());
        ImportRemark refusal = refusal(file);
        if (refusal != null) {
            return ExcelImportSummaryResponse.refused(refusal);
        }
        // BRD C-7: snapshot the current data before anything is imported, so a
        // bad import can always be recovered from. A failed snapshot aborts the
        // import — proceeding without the safety copy would defeat its purpose.
        String backupFile;
        try {
            backupFile = saveBackupSnapshot();
        } catch (IOException exception) {
            log.error("Could not save the pre-import backup snapshot", exception);
            return ExcelImportSummaryResponse.refused(aboutTheFile(ImportReasons.NO_BACKUP, Map.of()));
        }
        try (Workbook workbook = open(file)) {
            HierarchyImport plan = read(workbook, existingRows);
            ExcelImportCheckResponse.Outcome outcome = plan.outcome();
            Long importId = importUndoService.remember(file.getOriginalFilename(), outcome.toAdd(), plan.write());
            return ExcelImportSummaryResponse.of(outcome, backupFile, importId);
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    private HierarchyImport read(Workbook workbook, ExistingRows existingRows) {
        ExistingItems existing = existingRows == ExistingRows.LEAVE_OUT ? ExistingItems.of(importServices) : ExistingItems.none();
        return new HierarchyImport(workbook, structureProblems(workbook), existing, importServices, validator, userScope.currentUser().getFullName());
    }

    /**
     * V10 (SEC-05-05, SEC-08-02): refuse files that are not plain .xlsx
     * workbooks, or are too big, before anything else happens. Null when the
     * file may be imported.
     */
    @Nullable
    private static ImportRemark refusal(MultipartFile file) {
        String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (!name.endsWith(".xlsx")) {
            return aboutTheFile(ImportReasons.ONLY_XLSX, Map.of());
        }
        try (Workbook check = open(file)) {
            return refusalReason(check);
        } catch (IOException | RuntimeException exception) {
            log.info("Refused an unreadable workbook upload: {}", exception.toString());
            return aboutTheFile(ImportReasons.NOT_READABLE, Map.of());
        }
    }

    private static ImportRemark aboutTheFile(String message, Map<String, String> values) {
        return new ImportRemark(null, null, message, values);
    }

    private static XSSFWorkbook open(MultipartFile file) throws IOException {
        return new XSSFWorkbook(file.getInputStream());
    }

    /** Null when the workbook may be imported. */
    @Nullable
    static ImportRemark refusalReason(Workbook workbook) {
        if (workbook instanceof XSSFWorkbook xssf && xssf.isMacroEnabled()) {
            return aboutTheFile(ImportReasons.HAS_MACROS, Map.of());
        }
        if (workbook.getNumberOfSheets() > MAX_SHEETS) {
            return aboutTheFile(ImportReasons.TOO_MANY_SHEETS, Map.of("max", String.valueOf(MAX_SHEETS)));
        }
        for (Sheet sheet : workbook) {
            if (sheet.getLastRowNum() > MAX_ROWS_PER_SHEET) {
                return aboutTheFile(ImportReasons.TOO_MANY_ROWS, Map.of("sheet", sheet.getSheetName(), "max", String.valueOf(MAX_ROWS_PER_SHEET)));
            }
        }
        return null;
    }

    /**
     * Saves the snapshot and returns only its file name: the server's folders are
     * not the browser's business (V10 SEC-10-02). A random part keeps two imports
     * in the same second from overwriting each other, and the file is readable by
     * the server's user only where the file system allows it. Snapshots are
     * deleted after {@code app.excel.backup-retention-days} (SEC-04-06,
     * {@link ExcelBackupCleanupJob}).
     */
    private String saveBackupSnapshot() throws IOException {
        Path directory = Path.of(backupDirectory);
        Files.createDirectories(directory);
        byte[] random = new byte[4];
        BACKUP_NAMES.nextBytes(random);
        String fileName = ExcelBackupCleanupJob.FILE_PREFIX
                + LocalDateTime.now(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss"))
                + "-" + HexFormat.of().formatHex(random)
                + ExcelBackupCleanupJob.FILE_SUFFIX;
        Path target = directory.resolve(fileName);
        Files.write(target, exportWorkbook(), StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
        ownerOnly(target);
        log.info("Saved the pre-import backup snapshot {}", target.toAbsolutePath());
        return fileName;
    }

    private static void ownerOnly(Path file) {
        try {
            Files.setPosixFilePermissions(file, PosixFilePermissions.fromString("rw-------"));
        } catch (UnsupportedOperationException | IOException exception) {
            // Not a POSIX file system (for example Windows): keep the default permissions.
        }
    }

    private static List<ImportRemark> structureProblems(Workbook workbook) {
        List<ImportRemark> problems = new ArrayList<>();
        for (String sheetName : REQUIRED_SHEETS) {
            Sheet sheet = workbook.getSheet(sheetName);
            if (sheet == null) {
                problems.add(new ImportRemark(sheetName, null, ImportReasons.MISSING_SHEET, Map.of()));
            } else if (sheet.getRow(0) == null) {
                problems.add(new ImportRemark(sheetName, null, ImportReasons.MISSING_HEADER, Map.of()));
            }
        }
        return problems;
    }

    /** V66 (GS-FR-33): the personal growth records, one read-only sheet per kind. */
    private void writeGrowthSheets(Workbook workbook, CellStyle headerStyle) {
        com.visionmapping.dto.response.GrowthResponses.GrowthExport growth = growthExportService.export(userScope.currentUser().getId());
        writeRows(workbook, "Daily Log", List.of("Date", "Chapter", "Read", "Action", "Top Step ID", "Step Done", "Minutes", "Applied", "Lesson", "Routine Seconds", "What Happened"),
                growth.dailyEntries().stream()
                        .map(item -> List.of(item.entryDate(), item.chapter(), item.readDone(), value(item.actionText()), value(item.topStepId()), item.stepDone(), value(item.minutes()), value(item.applied()), value(item.lesson()), item.routineSeconds(), value(item.whatHappened())))
                        .toList(), headerStyle);
        writeRows(workbook, "Verses", List.of("ID", "Reference", "Own Words", "Life Area", "Why It Matters", "Verse of the Day", "Date", "Chapter", "Verse", "Verse Text"),
                growth.verses().stream()
                        .map(item -> List.of(item.id(), item.reference(), item.ownWords(), value(item.visionAreaName()), value(item.whyMatters()), item.ofTheDay(), item.verseDate(), value(item.chapter()), value(item.verseNumber()), value(item.verseText())))
                        .toList(), headerStyle);
        writeRows(workbook, "Profile Assessments", List.of("ID", "Taken On", "Answers", "Total", "Band"),
                growth.profileAssessments().stream()
                        .map(item -> List.of(item.id(), item.takenOn(), item.answers().toString(), item.total(), item.band()))
                        .toList(), headerStyle);
        writeRows(workbook, "Chain Checks", List.of("ID", "Taken On", "Answers", "Scores", "Focus Chain"),
                growth.chainFullChecks().stream()
                        .map(item -> List.of(item.id(), item.takenOn(), item.answers().toString(),
                                item.scores().stream().map(score -> score.chainKey() + " " + score.score()).toList().toString(), item.focusChain()))
                        .toList(), headerStyle);
        writeRows(workbook, "Chain Plans", List.of("Chain", "Limiting Belief", "Truer Statement", "This Week's Action", STATUS),
                growth.chainPlans().stream()
                        .map(item -> List.of(item.chainKey(), value(item.limitingBelief()), value(item.counterStatement()), value(item.weekAction()), item.status()))
                        .toList(), headerStyle);
        writeRows(workbook, "Goal Gaps", List.of("ID", "Goal ID", TYPE, "Description", "Source", "Source Needed",
                        "Partner ID", "Helper ID", "Resource Type", "Closed At"),
                growth.goalGaps().stream()
                        .map(item -> List.of(item.id(), item.goalId(), item.gapType(), item.description(), value(item.source()), item.sourceNeeded(),
                                value(item.partnerId()), value(item.helperId()), value(item.resourceType()), value(item.closedAt())))
                        .toList(), headerStyle);
        writeRows(workbook, "Setbacks", List.of("ID", "Goal ID", "Date", "What Happened", "Result", "Causes", "Lesson", "Next Try", STATUS),
                growth.setbacks().stream()
                        .map(item -> List.of(item.id(), value(item.goalId()), item.entryDate(), item.whatHappened(), value(item.result()), value(item.causes()), value(item.lesson()), value(item.nextTry()), item.status()))
                        .toList(), headerStyle);
        writeRows(workbook, "Criticism Log", List.of("ID", "Date", "Source", "What Was Said", "Useful Part", "Change Planned"),
                growth.criticismEntries().stream()
                        .map(item -> List.of(item.id(), item.entryDate(), item.source(), item.whatSaid(), value(item.usefulPart()), value(item.changePlanned())))
                        .toList(), headerStyle);
        writeRows(workbook, "Character Log", List.of("ID", "Date", "Quality", "Situation", "What I Did", "Result"),
                growth.characterEntries().stream()
                        .map(item -> List.of(item.id(), item.entryDate(), item.quality(), item.situation(), value(item.whatIDid()), value(item.result())))
                        .toList(), headerStyle);
        writeRows(workbook, "Relationship Log", List.of("ID", "Date", "Person", "What Happened", "Listened First", "Answered Gently", "Admitted My Part", "Did Good", STATUS, "Outcome"),
                growth.relationshipEntries().stream()
                        .map(item -> List.of(item.id(), item.entryDate(), item.person(), item.whatHappened(), item.listenedFirst(), item.answeredGently(), item.admittedPart(), item.didGood(), item.status(), value(item.outcome())))
                        .toList(), headerStyle);
        writeRows(workbook, "Passion Checks", List.of("Week Start", "Dream ID", "Energy", "Why It Matters"),
                growth.passionChecks().stream()
                        .map(item -> List.of(item.weekStart(), value(item.dreamId()), item.energy(), value(item.whyMatters())))
                        .toList(), headerStyle);
        // V67 (GW-NFR-06): the monthly vision check and Focus next month.
        writeRows(workbook, "Monthly Checks", List.of("Month Start", "Vision Still Fits", "Checked On", "Focus Next Month"),
                growth.monthlyChecks().stream()
                        .map(item -> List.of(item.monthStart(), value(item.visionStillFits()), value(item.visionCheckedOn()), value(item.nextMonthFocus())))
                        .toList(), headerStyle);
        // V68 (GM-NFR-04): every partner status change since V68.
        writeRows(workbook, "Partner Status Changes", List.of("Partner ID", "From Status", "To Status", "Changed At"),
                growth.partnerStatusChanges().stream()
                        .map(item -> List.of(item.partnerId(), item.fromStatus(), item.toStatus(), item.changedAt()))
                        .toList(), headerStyle);
    }

    private void writeRows(Workbook workbook, String sheetName, List<String> headers, List<? extends List<?>> rows, CellStyle headerStyle) {
        Sheet sheet = workbook.createSheet(sheetName);
        Row headerRow = sheet.createRow(0);
        for (int index = 0; index < headers.size(); index++) {
            Cell cell = headerRow.createCell(index);
            cell.setCellValue(headers.get(index));
            cell.setCellStyle(headerStyle);
        }

        // V10 (SEC-05-04): every value is written as text. A value that starts
        // like a formula also gets the "quote prefix" style, so the spreadsheet
        // keeps it as text even after someone edits the cell. Nothing visible
        // changes, and an import reads the same value back.
        CellStyle textOnly = workbook.createCellStyle();
        textOnly.setQuotePrefixed(true);
        for (int rowIndex = 0; rowIndex < rows.size(); rowIndex++) {
            Row row = sheet.createRow(rowIndex + 1);
            List<?> values = rows.get(rowIndex);
            for (int cellIndex = 0; cellIndex < values.size(); cellIndex++) {
                String text = String.valueOf(value(values.get(cellIndex)));
                Cell cell = row.createCell(cellIndex);
                cell.setCellValue(text);
                if (looksLikeFormula(text)) {
                    cell.setCellStyle(textOnly);
                }
            }
        }

        sheet.createFreezePane(0, 1);
        SheetColumns.fitAll(sheet, headers.size());
    }

    private CellStyle headerStyle(Workbook workbook) {
        CellStyle style = workbook.createCellStyle();
        Font font = workbook.createFont();
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return style;
    }

    /** V17 BL-FR-40: how the Obstacles sheet names an obstacle's placement. */
    static String placedOn(@Nullable ObstaclePlacement placement) {
        if (placement == ObstaclePlacement.TASK) {
            return "Task";
        }
        return placement == ObstaclePlacement.STEP ? "Step" : NOT_PLACED;
    }

    /** Fills a column's cell when it holds exactly this text. */
    private void highlightText(@Nullable Sheet sheet, int columnIndex, String text, IndexedColors color) {
        if (sheet == null) {
            return;
        }
        SheetConditionalFormatting formatting = sheet.getSheetConditionalFormatting();
        String column = CellReference.convertNumToColString(columnIndex);
        ConditionalFormattingRule rule = formatting.createConditionalFormattingRule("$" + column + "2=\"" + text + "\"");
        PatternFormatting fill = rule.createPatternFormatting();
        fill.setFillBackgroundColor(color.getIndex());
        fill.setFillPattern(PatternFormatting.SOLID_FOREGROUND);
        formatting.addConditionalFormatting(new CellRangeAddress[] {CellRangeAddress.valueOf(column + "2:" + column + "501")}, rule);
    }

    static boolean looksLikeFormula(String text) {
        return !text.isEmpty() && FORMULA_TRIGGERS.indexOf(text.charAt(0)) >= 0;
    }

    private Object value(@Nullable Object value) {
        return value == null ? "" : value;
    }

    private List<Object> withCost(List<Object> cells, @org.jspecify.annotations.Nullable StepCostResponse cost) {
        List<Object> row = new ArrayList<>(cells);
        if (cost != null) {
            row.addAll(List.of(value(cost.estimatedCost()), value(cost.paidCost()), cost.currency(), value(cost.paidOn())));
        }
        return row;
    }
}
