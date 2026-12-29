package com.visionmapping.excel;

import static com.visionmapping.excel.WorkbookSchema.DREAMS;
import static com.visionmapping.excel.WorkbookSchema.GOALS;
import static com.visionmapping.excel.WorkbookSchema.HELPERS;
import static com.visionmapping.excel.WorkbookSchema.OBSTACLES;
import static com.visionmapping.excel.WorkbookSchema.OBSTACLE_HELPERS;
import static com.visionmapping.excel.WorkbookSchema.OWNER;
import static com.visionmapping.excel.WorkbookSchema.STEPS;
import static com.visionmapping.excel.WorkbookSchema.TASKS;
import static com.visionmapping.excel.WorkbookSchema.TITLE;
import static com.visionmapping.excel.WorkbookSchema.VISION_AREAS;

import com.visionmapping.dto.request.DreamRequest;
import com.visionmapping.dto.request.GoalRequest;
import com.visionmapping.dto.request.HelperRequest;
import com.visionmapping.dto.request.ObstacleHelperLinkRequest;
import com.visionmapping.dto.request.ObstacleRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.request.VisionAreaRequest;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.dto.response.ExcelImportCheckResponse;
import com.visionmapping.dto.response.HelperResponse;
import com.visionmapping.dto.response.ImportRemark;
import com.visionmapping.dto.response.StepCostResponse;
import com.visionmapping.entity.enums.Currency;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.DreamType;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.LifecycleStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.ScheduleMode;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.excel.ExistingItems.Kind;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.function.LongFunction;
import java.util.function.LongSupplier;
import java.util.function.ToLongFunction;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.jspecify.annotations.Nullable;

/**
 * Recreates a workbook's Vision Area → Dream → Goal → Step → Task hierarchy
 * for the current user. Each sheet's own "ID" column is the exporting user's
 * database id; it means nothing here, so it is used only to link children to
 * their parents through the maps below. A child may name its parent by that ID
 * or by the parent's Code (column 2, such as {@code G-002}), so rows typed by
 * hand, which have no ID, can still be linked. A row is skipped (never fatal)
 * when its data is invalid or its parent was itself skipped.
 *
 * <p>V17 BL-FR-41: obstacles are imported last. A row with a Task or Step ID
 * is placed there; a row with only a Dream or Goal ID is imported as "not
 * placed" and reported as a remark, never skipped.
 *
 * <p>V108 (FR-108-31, FR-110-06): reading and writing are two steps. The
 * constructor reads every row, applies every rule and compares it with the
 * plan, and changes nothing: that is the check before an import. {@link #write()}
 * then adds exactly the rows the check counted.
 */
class HierarchyImport {

    private static final BigDecimal ZERO = BigDecimal.ZERO;
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);
    private static final int MAX_HELPERS = 10;
    private static final String MAX = "max";

    /** The heading of the column each value comes from, for the reasons (FR-108-34). */
    private static final Map<String, String> COLUMNS = Map.ofEntries(
            Map.entry("name", "Name"), Map.entry("title", TITLE), Map.entry("description", "Description"),
            Map.entry("whyImportant", "Why Important"), Map.entry("successDefinition", "Success Definition"),
            Map.entry("successCriteria", "Success Criteria"), Map.entry("owner", OWNER), Map.entry("sequenceNumber", "Sequence"),
            Map.entry("blockerReason", "Blocker"), Map.entry("nextAction", "Next Action"), Map.entry("solution", "Solution"),
            Map.entry("details", "Details"), Map.entry("linkUrl", "Link"), Map.entry("referenceCode", "Reference Code"), Map.entry("note", "Note"));

    private final ImportServices services;
    private final Validator validator;
    private final ExistingItems existing;
    /** An older workbook has no Owner on its steps; they are the person's own. */
    private final String defaultOwner;

    private final Map<String, ImportRow> areas = new HashMap<>();
    private final Map<String, ImportRow> dreams = new HashMap<>();
    private final Map<String, ImportRow> goals = new HashMap<>();
    private final Map<String, ImportRow> steps = new HashMap<>();
    private final Map<String, ImportRow> tasks = new HashMap<>();
    // V38: workbook obstacle ids and helper ids or codes, for the Obstacle Helpers sheet.
    private final Map<String, ImportRow> obstacles = new HashMap<>();
    private final Map<String, ImportRow> helpers = new HashMap<>();
    // Each task's step, to spot an obstacle row whose Step ID and Task ID disagree.
    private final Map<ImportRow, ImportRow> stepOfTask = new HashMap<>();
    /** Steps this workbook adds as Completed; their unfinished tasks do not open them again. */
    private final Set<ImportRow> addedCompleted = new HashSet<>();
    /** Goals this workbook adds as Completed, also when a step under them is not. */
    private final Set<ImportRow> completedGoals = new HashSet<>();
    private final Map<ImportRow, Set<Object>> helpersOnObstacle = new HashMap<>();

    private final List<ImportRow> rowsToAdd = new ArrayList<>();
    private final Map<String, Integer> toAddBySheet = new LinkedHashMap<>();
    private final Map<String, Integer> thereBySheet = new LinkedHashMap<>();
    private final List<ImportRemark> problems = new ArrayList<>();
    private final List<ImportRemark> remarks = new ArrayList<>();
    private int skipped;
    private int unplacedObstacles;

    private final Map<ExistingItems.Kind, List<Long>> addedIds = new EnumMap<>(ExistingItems.Kind.class);
    private final List<Long> addedPartners = new ArrayList<>();
    private final List<AddedByImport.HelperLink> addedLinks = new ArrayList<>();

    HierarchyImport(Workbook workbook, List<ImportRemark> structure, ExistingItems existing, ImportServices services, Validator validator,
                    String defaultOwner) {
        this.services = services;
        this.validator = validator;
        this.existing = existing;
        this.defaultOwner = defaultOwner;
        problems.addAll(structure);
        eachRow(workbook.getSheet(VISION_AREAS), VISION_AREAS, this::readArea);
        eachRow(workbook.getSheet(DREAMS), DREAMS, this::readDream);
        eachRow(workbook.getSheet(GOALS), GOALS, this::readGoal);
        eachRow(workbook.getSheet(STEPS), STEPS, this::readStep);
        eachRow(workbook.getSheet(TASKS), TASKS, this::readTask);
        eachRow(workbook.getSheet(OBSTACLES), OBSTACLES, this::readObstacle);
        // V38 (OH-FR-12): optional; a workbook from before V38 has neither sheet.
        if (workbook.getSheet(HELPERS) != null) {
            eachRow(workbook.getSheet(HELPERS), HELPERS, this::readHelper);
        }
        if (workbook.getSheet(OBSTACLE_HELPERS) != null) {
            eachRow(workbook.getSheet(OBSTACLE_HELPERS), OBSTACLE_HELPERS, this::readObstacleHelper);
        }
        if (unplacedObstacles > 0) {
            remarks.add(0, new ImportRemark(OBSTACLES, null, ImportReasons.NEEDS_A_STEP, Map.of("count", String.valueOf(unplacedObstacles))));
        }
    }

    /** What writing this will add, leave out and skip. */
    ExcelImportCheckResponse.Outcome outcome() {
        int there = thereBySheet.values().stream().mapToInt(Integer::intValue).sum();
        return new ExcelImportCheckResponse.Outcome(rowsToAdd.size(), skipped, there, toAddBySheet, thereBySheet, problems, remarks);
    }

    /** Adds the rows, parents first, and says which records they became. */
    AddedByImport write() {
        rowsToAdd.forEach(ImportRow::write);
        // Unfinished steps and tasks added below them may have opened these again.
        completedGoals.forEach(goal -> services.goals().keepCompleted(goal.id()));
        return new AddedByImport(added(Kind.AREA), added(Kind.DREAM), added(Kind.GOAL), added(Kind.STEP), added(Kind.TASK), added(Kind.OBSTACLE),
                added(Kind.HELPER), addedPartners, addedLinks);
    }

    private List<Long> added(Kind kind) {
        return addedIds.getOrDefault(kind, List.of());
    }

    // --- The sheets ------------------------------------------------------------

    private ImportRow readArea(RowReader reader) {
        String name = reader.requiredText(2);
        VisionAreaRequest request = valid(new VisionAreaRequest(
                name,
                reader.textOrNull(3),
                null,
                reader.enumValue(Priority.class, 4),
                null,
                reader.enumValue(LifecycleStatus.class, 5)));
        ImportRow row = item(Kind.AREA, "", name, reader, () -> services.visionAreas().createVisionArea(request).id());
        remember(reader, areas, row);
        return row;
    }

    private ImportRow readDream(RowReader reader) {
        ImportRow area = parent(areas, reader.requiredKey(2), VISION_AREAS);
        String title = reader.requiredText(3);
        LongFunction<DreamRequest> request = areaId -> new DreamRequest(
                areaId,
                title,
                null,
                reader.textOrNull(4),
                reader.textOrNull(5),
                reader.enumValue(DreamType.class, 6),
                reader.enumValue(Priority.class, 7),
                null,
                reader.dateOrNull(8),
                reader.enumValue(DreamStatus.class, 9),
                false,
                null,
                null,
                ScheduleMode.BOTTOM_UP,
                null, null, null, null, null, null, null, null,
                // V72.1 (FR-72.1-37): the last column, empty in older workbooks.
                reader.dateOrNull(10));
        DreamRequest checked = valid(request.apply(area.idToCheck()));
        requireDatesInOrder(checked.startDate(), checked.targetDate());
        if (checked.status() != DreamStatus.IDEA && checked.whyImportant() == null) {
            throw new RowParseException(ImportReasons.DREAM_NEEDS_WHY);
        }
        ImportRow row = item(Kind.DREAM, area.place(), title, reader, () -> services.dreams().createDream(request.apply(area.id())).id());
        remember(reader, dreams, row);
        return row;
    }

    private ImportRow readGoal(RowReader reader) {
        ImportRow dream = parent(dreams, reader.requiredKey(2), DREAMS);
        String title = reader.requiredText(3);
        LongFunction<GoalRequest> request = dreamId -> new GoalRequest(
                dreamId,
                title,
                null,
                reader.textOrNull(4),
                reader.enumValue(Priority.class, 5),
                null,
                reader.dateOrNull(6),
                reader.enumValue(WorkStatus.class, 7),
                false,
                null,
                ScheduleMode.BOTTOM_UP,
                null,
                reader.dateOrNull(9));
        GoalRequest checked = valid(request.apply(dream.idToCheck()));
        requireDatesInOrder(checked.startDate(), checked.targetDate());
        ImportRow row = item(Kind.GOAL, dream.place(), title, reader, () -> services.goals().createGoal(request.apply(dream.id())).id());
        remember(reader, goals, row);
        if (!row.alreadyThere() && checked.status() == WorkStatus.COMPLETED) {
            completedGoals.add(row);
        }
        return row;
    }

    private ImportRow readStep(RowReader reader) {
        ImportRow goal = parent(goals, reader.requiredKey(2), GOALS);
        String title = reader.requiredText(3);
        String owner = reader.textOrNull(10);
        LongFunction<VisionStepRequest> request = goalId -> new VisionStepRequest(
                goalId,
                title,
                null,
                owner == null ? defaultOwner : owner,
                reader.intOrDefault(4, 1),
                reader.bool(5),
                reader.enumValue(Priority.class, 6),
                reader.dateOrNull(7),
                reader.enumValue(WorkStatus.class, 8),
                null, null, null, null,
                reader.dateOrNull(12));
        VisionStepRequest checked = valid(request.apply(goal.idToCheck()));
        requireDatesInOrder(checked.startDate(), checked.targetDate());
        Optional<StepCostResponse> cost = costOf(reader);
        ImportRow row = item(Kind.STEP, goal.place(), title, reader, () -> {
            Long id = services.steps().createStep(request.apply(goal.id())).id();
            cost.ifPresent(amounts -> services.money().imported(id, amounts));
            return id;
        });
        remember(reader, steps, row);
        if (!row.alreadyThere() && checked.status() == WorkStatus.COMPLETED) {
            addedCompleted.add(row);
        }
        return row;
    }

    /** V134 (FR-134-32): the last columns, when the workbook has them. An amount without a currency is in US dollars. */
    private static Optional<StepCostResponse> costOf(RowReader reader) {
        BigDecimal estimated = reader.amountOrNull(13);
        BigDecimal paid = reader.amountOrNull(14);
        if (estimated == null && paid == null) {
            return Optional.empty();
        }
        Currency currency = reader.textOrNull(15) == null ? Currency.USD : reader.enumValue(Currency.class, 15);
        return Optional.of(new StepCostResponse(null, currency, wholeWhenRiel(reader, 13, estimated, currency),
                wholeWhenRiel(reader, 14, paid, currency), reader.dateOrNull(16)));
    }

    @Nullable
    private static BigDecimal wholeWhenRiel(RowReader reader, int column, @Nullable BigDecimal amount, Currency currency) {
        if (amount != null && currency == Currency.KHR && amount.stripTrailingZeros().scale() > 0) {
            throw reader.wrong(ImportReasons.NOT_AN_AMOUNT, column, amount.toPlainString());
        }
        return amount;
    }

    private ImportRow readTask(RowReader reader) {
        ImportRow step = parent(steps, reader.requiredKey(2), STEPS);
        String title = reader.requiredText(3);
        WorkStatus status = reader.enumValue(WorkStatus.class, 8);
        String blockerReason = reader.textOrNull(10);
        if (status == WorkStatus.BLOCKED && blockerReason == null) {
            throw new RowParseException(ImportReasons.BLOCKED_NEEDS_REASON);
        }
        BigDecimal progress = reader.decimalOrDefault(9, ZERO);
        if (progress.compareTo(ZERO) < 0 || progress.compareTo(ONE_HUNDRED) > 0) {
            throw new RowParseException(ImportReasons.PROGRESS_RANGE);
        }
        LongFunction<TaskItemRequest> request = stepId -> new TaskItemRequest(
                stepId,
                title,
                null,
                reader.requiredText(4),
                reader.enumValue(Priority.class, 5),
                null,
                reader.dateOrNull(6),
                reader.requiredDate(7),
                status,
                progress,
                null,
                null,
                blockerReason,
                reader.textOrNull(11),
                // FR-34: energy demand isn't imported from the workbook — it's
                // an in-app tag; existing rows read as NEUTRAL (BR-27).
                null);
        valid(request.apply(step.idToCheck()));
        ImportRow row = item(Kind.TASK, step.place(), title, reader,
                () -> services.tasks().createTask(request.apply(step.id()), addedCompleted.contains(step)).id());
        remember(reader, tasks, row);
        stepOfTask.put(row, step);
        return row;
    }

    /**
     * V17 BL-FR-41. Columns: ID, Dream ID, Goal ID, Step ID, Task ID, Title,
     * Type, Severity, Status, Solution (and "Placed on", which is ignored).
     * Resolved and Accepted rows are skipped with a reason: the app needs a
     * root cause or three alternatives for them, and the sheet holds neither.
     * One that is in the plan already needs nothing, so it is left out first.
     */
    private ImportRow readObstacle(RowReader reader) {
        String taskKey = reader.keyOrNull(4);
        ImportRow task = mapped(tasks, taskKey);
        ImportRow step = mapped(steps, reader.keyOrNull(3));
        ImportRow goal = mapped(goals, reader.keyOrNull(2));
        ImportRow dream = mapped(dreams, reader.keyOrNull(1));
        String title = reader.requiredText(5);
        String place = ExistingItems.obstaclePlace(place(task), place(step), place(goal), place(dream));
        Long there = existing.find(Kind.OBSTACLE, place, title, reader.keyOrNull(0));
        if (there != null) {
            return rememberObstacle(reader, ImportRow.there(there));
        }
        ObstacleStatus status = reader.enumValue(ObstacleStatus.class, 8);
        if (status == ObstacleStatus.RESOLVED || status == ObstacleStatus.ACCEPTED) {
            throw new RowParseException(ImportReasons.CLOSED_OBSTACLE);
        }
        ObstacleType type = reader.enumValue(ObstacleType.class, 6);
        Severity severity = reader.enumValue(Severity.class, 7);
        String solution = reader.textOrNull(9);
        ImportRow onStep = task == null ? step : null;
        ToLongFunction<ImportRow> anyId = ImportRow::idToCheck;
        valid(obstacle(new ObstaclePlace(dream, goal, onStep, task), anyId, title, type, severity, solution, status));
        if (taskKey != null && task == null) {
            remarks.add(remark(reader, OBSTACLES, ImportReasons.TASK_LEFT_OUT));
        }
        if (task != null && step != null && !step.equals(stepOfTask.get(task))) {
            remarks.add(remark(reader, OBSTACLES, ImportReasons.STEP_AND_TASK_DISAGREE));
        }
        if (task == null && step == null) {
            unplacedObstacles++;
        }
        return rememberObstacle(reader, toAdd(Kind.OBSTACLE, () -> services.obstacles().createObstacleAllowingUnplaced(
                obstacle(new ObstaclePlace(dream, goal, onStep, task), ImportRow::id, title, type, severity, solution, status)).id()));
    }

    private record ObstaclePlace(@Nullable ImportRow dream, @Nullable ImportRow goal, @Nullable ImportRow step, @Nullable ImportRow task) {
    }

    private static ObstacleRequest obstacle(ObstaclePlace place, ToLongFunction<ImportRow> id, String title, ObstacleType type, Severity severity,
                                            @Nullable String solution, ObstacleStatus status) {
        return new ObstacleRequest(idOf(place.dream(), id), idOf(place.goal(), id), idOf(place.step(), id), idOf(place.task(), id),
                title, null, type, severity,
                null, solution, null, null,
                null, null, null, null, null, null, null, null,
                null, null, null, null, null, null, null,
                null, status);
    }

    /** Column 1 of this sheet is the Dream ID, not a code, so only the row's own ID is remembered. */
    private ImportRow rememberObstacle(RowReader reader, ImportRow row) {
        String workbookId = reader.keyOrNull(0);
        if (workbookId != null) {
            obstacles.put(workbookId, row);
        }
        return row;
    }

    /**
     * V38 (OH-FR-12). Columns: ID, Code, Category, Kind, Name, Details, Link,
     * Partner ID, Reference Code. Partner ID is ignored: partners are not
     * imported, so the exporting user's partner ids mean nothing here.
     * Reference Code (V38.2) is last so workbooks from before it still import.
     */
    private ImportRow readHelper(RowReader reader) {
        String name = reader.requiredText(4);
        HelperRequest request = valid(new HelperRequest(
                reader.enumValue(ObstacleType.class, 2),
                reader.enumValue(HelperKind.class, 3),
                name,
                reader.textOrNull(5),
                reader.textOrNull(6),
                null,
                false,
                reader.textOrNull(8)));
        ImportRow row = item(Kind.HELPER, request.category().name(), name, reader, () -> {
            HelperResponse helper = services.helpers().createHelper(request);
            // V80 (FR-80-02): a new person also becomes a partner, which an undo has to take along.
            if (helper.partnerId() != null && !helper.partnerMatched()) {
                addedPartners.add(helper.partnerId());
            }
            return helper.id();
        });
        remember(reader, helpers, row);
        return row;
    }

    /** V38 (OH-FR-12). Columns: Obstacle ID, Helper ID or Code, Help Status, Note. */
    private ImportRow readObstacleHelper(RowReader reader) {
        ImportRow obstacle = parent(obstacles, reader.requiredKey(0), OBSTACLES);
        ImportRow helper = parent(helpers, reader.requiredKey(1), HELPERS);
        if (helper.alreadyThere() && existing.helpersOf(obstacle).contains(helper.id())) {
            return ImportRow.there(helper.id());
        }
        HelpStatus status = reader.textOrNull(2) == null ? HelpStatus.TO_ASK : reader.enumValue(HelpStatus.class, 2);
        String note = reader.textOrNull(3);
        valid(new ObstacleHelperLinkRequest(helper.idToCheck(), status, note));
        Set<Object> onIt = helpersOnObstacle.computeIfAbsent(obstacle, row -> new HashSet<>(existing.helpersOf(row)));
        if (onIt.size() >= MAX_HELPERS) {
            throw new RowParseException(ImportReasons.TOO_MANY_HELPERS, Map.of(MAX, String.valueOf(MAX_HELPERS)));
        }
        if (!onIt.add(helper.alreadyThere() ? helper.id() : helper)) {
            throw new RowParseException(ImportReasons.HELPER_TWICE);
        }
        return ImportRow.toAdd(row -> {
            services.obstacles().addHelper(obstacle.id(), new ObstacleHelperLinkRequest(helper.id(), status, note));
            if (obstacle.alreadyThere()) {
                addedLinks.add(new AddedByImport.HelperLink(obstacle.id(), helper.id()));
            }
        });
    }

    // --- One row at a time -------------------------------------------------------

    /** The record the plan has already, or one to add. */
    private ImportRow item(Kind kind, String place, String title, RowReader reader, LongSupplier create) {
        Long there = existing.find(kind, place, title, reader.keyOrNull(0));
        return there == null ? toAdd(kind, create) : ImportRow.there(there);
    }

    private ImportRow toAdd(Kind kind, LongSupplier create) {
        return ImportRow.toAdd(row -> {
            long id = create.getAsLong();
            row.added(id);
            addedIds.computeIfAbsent(kind, any -> new ArrayList<>()).add(id);
        });
    }

    private static void requireDatesInOrder(@Nullable LocalDate start, @Nullable LocalDate target) {
        if (start != null && target != null && start.isAfter(target)) {
            throw new RowParseException(ImportReasons.START_AFTER_TARGET);
        }
    }

    @Nullable
    private static Long idOf(@Nullable ImportRow row, ToLongFunction<ImportRow> id) {
        return row == null ? null : id.applyAsLong(row);
    }

    @Nullable
    private static String place(@Nullable ImportRow row) {
        return row == null ? null : row.place();
    }

    @Nullable
    private static ImportRow mapped(Map<String, ImportRow> rows, @Nullable String workbookKey) {
        return workbookKey == null ? null : rows.get(workbookKey);
    }

    private static ImportRow parent(Map<String, ImportRow> parents, String workbookKey, String parentSheet) {
        ImportRow parent = parents.get(workbookKey);
        if (parent == null) {
            throw new RowParseException(ImportReasons.NO_PARENT, Map.of("key", workbookKey, "sheet", parentSheet));
        }
        return parent;
    }

    /** Remembers the record under the row's ID and under its Code, so a child may name either. */
    private static void remember(RowReader reader, Map<String, ImportRow> rows, ImportRow row) {
        String workbookId = reader.keyOrNull(0);
        if (workbookId != null) {
            rows.put(workbookId, row);
        }
        String code = reader.keyOrNull(1);
        if (code != null) {
            rows.putIfAbsent(code, row);
        }
    }

    private static ImportRemark remark(RowReader reader, String sheet, String message) {
        return new ImportRemark(sheet, reader.rowNumber(), message, Map.of());
    }

    private void eachRow(@Nullable Sheet sheet, String sheetName, Function<RowReader, ImportRow> read) {
        toAddBySheet.put(sheetName, 0);
        if (sheet == null) {
            return;
        }
        for (int rowIndex = 1; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
            Row row = sheet.getRow(rowIndex);
            if (row == null) {
                continue;
            }
            RowReader reader = new RowReader(row);
            if (reader.isBlank()) {
                continue;
            }
            try {
                ImportRow item = read.apply(reader);
                if (item.alreadyThere()) {
                    thereBySheet.merge(sheetName, 1, Integer::sum);
                } else {
                    rowsToAdd.add(item);
                    toAddBySheet.merge(sheetName, 1, Integer::sum);
                }
            } catch (RowParseException exception) {
                skipped++;
                problems.add(new ImportRemark(sheetName, reader.rowNumber(), exception.getMessage(), exception.values()));
            }
        }
    }

    /**
     * V10 (SEC-08-01): the same checks a form submission gets, before anything
     * is saved. A row that fails is skipped with the reason, instead of failing
     * later at the database.
     */
    private <T> T valid(T request) {
        ConstraintViolation<T> first = validator.validate(request).stream()
                .min(Comparator.comparing(violation -> violation.getPropertyPath().toString()))
                .orElse(null);
        if (first == null) {
            return request;
        }
        String property = first.getPropertyPath().toString();
        String column = COLUMNS.getOrDefault(property, property);
        Object rule = first.getConstraintDescriptor().getAnnotation();
        if (rule instanceof Size size) {
            throw new RowParseException(ImportReasons.TOO_LONG, Map.of("column", column, MAX, String.valueOf(size.max())));
        }
        if (rule instanceof NotBlank || rule instanceof NotNull) {
            throw new RowParseException(ImportReasons.EMPTY, Map.of("column", column));
        }
        if (rule instanceof Pattern && "linkUrl".equals(property)) {
            throw new RowParseException(ImportReasons.LINK_START);
        }
        throw new RowParseException(ImportReasons.NOT_VALID, Map.of("column", column));
    }
}
