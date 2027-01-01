package com.visionmapping.service.connector.mcp;

import com.visionmapping.dto.request.HideWarningRequest;
import com.visionmapping.dto.request.PlanNothingNeededRequest;
import com.visionmapping.dto.response.EarlyWarningResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.PlanStatusResponse;
import com.visionmapping.dto.response.PlanStatusResponse.PlanItem;
import com.visionmapping.dto.response.PlanStatusResponse.Stage;
import com.visionmapping.dto.response.SelfAssessmentItemResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.EarlyWarningKind;
import com.visionmapping.entity.enums.Relevance;
import com.visionmapping.entity.enums.StrengthKind;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.MilestoneService;
import com.visionmapping.service.PlanStatusService;
import com.visionmapping.service.SelfAssessmentService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.ai.PlanBuilderDraftService;
import com.visionmapping.service.money.EarlyWarningService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.util.Copies;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V148 (BRD V148): the Plan checklist as Claude works with it. Each open row
 * says which tool finishes it, and "Nothing needed for now" is kept as fields,
 * so a change has a before, an after and an undo. Claude never ticks a row: the
 * plan changes and the row follows (BR-148-02). Money and My situation stay in
 * the app (BR-148-03).
 */
@Component
@RequiredArgsConstructor
@SuppressWarnings("java:S107")
public class McpPlanChecklist {

    static final String RESOURCES = "RESOURCES";
    static final String PEOPLE = "PEOPLE";

    /** The early warnings that hold nothing about money, costs or My situation (FR-148-21, FR-148-22). */
    static final Set<EarlyWarningKind> SHOWN_KINDS = Set.of(EarlyWarningKind.HOURS, EarlyWarningKind.TOP_GAP, EarlyWarningKind.NO_HELPER);

    private static final List<String> CORE_ORDER = List.of("STATEMENT", "GOALS", "STEPS", "DATES");
    private static final String TITLE = "title";

    private final PlanStatusService planStatus;
    private final MilestoneService milestones;
    private final SelfAssessmentService selfAssessment;
    private final EarlyWarningService earlyWarnings;
    private final PlanBuilderDraftService drafts;
    private final GoalService goals;
    private final VisionStepService steps;
    private final TaskItemService tasks;
    private final McpSupport support;

    /** What {@code update_record} may set (FR-148-08). */
    public record NothingNeededFields(Boolean resourcesNothingNeeded, @Size(max = 500) String resourcesNote,
                                      Boolean peopleNothingNeeded, @Size(max = 500) String peopleNote) {
    }

    /** One dream's checklist. The four nothing-needed fields carry the names {@link NothingNeededFields} sets. */
    public record Checklist(Long dreamId, String code, String title, boolean planReady, int coreDone, int coreTotal, int extrasDone,
                            int extrasTotal, @Nullable Map<String, Object> next, List<Map<String, Object>> stages,
                            boolean resourcesNothingNeeded, @Nullable String resourcesNote, boolean peopleNothingNeeded,
                            @Nullable String peopleNote, List<Map<String, Object>> reachedGoals,
                            @Nullable Map<String, Object> firstTask, @Nullable Map<String, Object> draft, String openInVms) {

        public Checklist {
            next = Copies.map(next);
            firstTask = Copies.map(firstTask);
            draft = Copies.map(draft);
            stages = Copies.list(stages);
            reachedGoals = Copies.list(reachedGoals);
        }
    }

    // ------------------------------------------------------------------ reading

    Checklist read(Long dreamId) {
        PlanStatusResponse status = planStatus.statusFor(dreamId, McpArgs.MAX_LIST);
        Object dream = support.records().get(McpKind.DREAM, dreamId);
        String code = Objects.requireNonNullElse(support.records().code(dream), String.valueOf(dreamId));
        Map<Long, GoalResponse> goalsById = goals.listGoals(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(goal -> dreamId.equals(goal.dreamId())).collect(Collectors.toMap(GoalResponse::id, Function.identity()));
        List<Map<String, Object>> rows = status.stages().stream().map(stage -> row(stage, dreamId, code, goalsById)).toList();
        Stage resources = stage(status, RESOURCES);
        Stage people = stage(status, PEOPLE);
        return new Checklist(dreamId, code, support.merge().value(dream, TITLE).asString(""), status.planReady(), status.coreDone(),
                status.coreTotal(), status.extrasDone(), status.extrasTotal(), next(rows), rows,
                marked(resources), resources.nothingNeededNote(), marked(people), people.nothingNeededNote(),
                reached(dreamId, status), status.planReady() ? firstTask(goalsById) : null, draft(dreamId),
                support.frontendUrl() + "/plan?dreamId=" + dreamId);
    }

    private static Stage stage(PlanStatusResponse status, String key) {
        return status.stages().stream().filter(stage -> stage.key().equals(key)).findFirst().orElseThrow();
    }

    private static boolean marked(Stage stage) {
        return PlanStatusResponse.NOTHING_NEEDED.equals(stage.state());
    }

    private Map<String, Object> row(Stage stage, Long dreamId, String code, Map<Long, GoalResponse> goalsById) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("key", stage.key());
        row.put("label", stage.label());
        row.put("group", stage.group());
        row.put("state", stage.state());
        row.put("done", stage.done());
        row.put("detail", stage.detail());
        if (!stage.numbers().isEmpty()) {
            Map<String, Object> numbers = new LinkedHashMap<>();
            stage.numbers().forEach((name, value) -> numbers.put(McpSupport.snake(name), value));
            row.put("numbers", numbers);
        }
        if (marked(stage)) {
            putIfThere(row, "nothing_needed_note", stage.nothingNeededNote());
            putIfThere(row, "nothing_needed_on", stage.nothingNeededOn());
        }
        if (PlanStatusResponse.TODO.equals(stage.state())) {
            List<Map<String, Object>> missing = "STRENGTHS".equals(stage.key()) ? openGaps(dreamId)
                    : stage.missing().stream().map(item -> missing(stage.key(), item, goalsById)).toList();
            if (!missing.isEmpty()) {
                row.put("missing", missing);
            }
            long total = Math.max(stage.numbers().getOrDefault("goalsWithoutSteps", 0L), stage.numbers().getOrDefault("undatedSteps", 0L));
            if (total > missing.size()) {
                row.put("and_more", total - missing.size());
            }
            row.put("how", how(stage.key(), dreamId, code));
        }
        return row;
    }

    private static Map<String, Object> missing(String key, PlanItem item, Map<Long, GoalResponse> goalsById) {
        Map<String, Object> missing = new LinkedHashMap<>();
        missing.put("code", item.code());
        missing.put(TITLE, item.title());
        GoalResponse goal = "DATES".equals(key) ? goalsById.get(item.goalId()) : null;
        if (goal != null) {
            missing.put("goal", goal.code());
        }
        return missing;
    }

    /** FR-148-05: the same two rules as the profile itself (BR-63, FR-79-04). */
    private List<Map<String, Object>> openGaps(Long dreamId) {
        List<Map<String, Object>> open = new ArrayList<>();
        for (SelfAssessmentItemResponse item : selfAssessment.listItems(dreamId, ArchiveFilter.ACTIVE_ONLY)) {
            List<String> needs = new ArrayList<>();
            if (item.relevance() == Relevance.HIGH && item.kind() == StrengthKind.WEAKNESS && item.coverMethod() == null) {
                needs.add("a way to cover it (run_action cover)");
            }
            if (item.relevance() == Relevance.HIGH && (item.evidence() == null || item.evidence().isBlank())) {
                needs.add("a real example (update_record evidence)");
            }
            if (!needs.isEmpty() && open.size() < McpArgs.MAX_LIST) {
                Map<String, Object> gap = new LinkedHashMap<>();
                gap.put("id", item.id());
                gap.put(TITLE, item.description());
                gap.put("needs", needs);
                open.add(gap);
            }
        }
        return open;
    }

    /** FR-148-03: the tool that finishes a row, with the fields it needs. */
    private static String how(String key, Long dreamId, String code) {
        return switch (key) {
            case "STATEMENT" -> "update_dream with dream " + code + ", why_important and success_definition.";
            case "GOALS" -> "add_goal with dream " + code + ", once for each major result; more than 3 at once with start_plan_batch.";
            case "STEPS" -> "add_step for each goal in missing. No goal yet: add goals first.";
            case "DATES" -> "update_step with target_date for each step in missing; for many, preview_plan_changes. No step yet: add steps first.";
            case "STRENGTHS" -> "add_record kind self_assessment, parent " + code + ": at least one STRENGTH and one WEAKNESS, each with "
                    + "evidence; then run_action cover on each important weakness.";
            case "INNER" -> "add_record kind inner_blocker with blocker, practice and dream_id " + dreamId + ".";
            case RESOURCES -> "add_obstacle on a step or task of this dream; or, when nothing is missing, update_record kind plan_status, id "
                    + code + ", resources_nothing_needed true.";
            case PEOPLE -> "add_partner or update_partner with related " + code + " or one of its goals (a step or task does not count); or, "
                    + "when nobody is needed, update_record kind plan_status, id " + code + ", people_nothing_needed true.";
            default -> "Open the Plan checklist in the app.";
        };
    }

    @Nullable
    private static Map<String, Object> next(List<Map<String, Object>> rows) {
        return CORE_ORDER.stream()
                .flatMap(key -> rows.stream().filter(row -> key.equals(row.get("key")) && PlanStatusResponse.TODO.equals(row.get("state"))))
                .findFirst()
                .map(row -> {
                    Map<String, Object> next = new LinkedHashMap<>();
                    next.put("row", row.get("key"));
                    next.put("detail", row.get("detail"));
                    next.put("how", row.get("how"));
                    return next;
                }).orElse(null);
    }

    /** FR-148-14: matched by title, as the page does (FR-54-15). */
    private List<Map<String, Object>> reached(Long dreamId, PlanStatusResponse status) {
        if (status.reachedGoals().isEmpty()) {
            return List.of();
        }
        Set<String> titles = milestones.listKept(dreamId, false).stream().map(milestone -> plain(milestone.title())).collect(Collectors.toSet());
        return status.reachedGoals().stream().map(goal -> {
            Map<String, Object> reached = new LinkedHashMap<>();
            reached.put("code", goal.code());
            reached.put(TITLE, goal.title());
            putIfThere(reached, "date", goal.date());
            reached.put("is_milestone", titles.contains(plain(goal.title())));
            return reached;
        }).toList();
    }

    private static String plain(String title) {
        return title.strip().toLowerCase(Locale.ROOT);
    }

    /** FR-148-07: earliest due date, then goal order, step order and task order, as Put my first task on Today (FR-71-06). */
    @Nullable
    private Map<String, Object> firstTask(Map<Long, GoalResponse> goalsById) {
        Map<Long, VisionStepResponse> stepsById = steps.listSteps(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(step -> step.hiddenBy() == null && !step.hidden() && goalsById.containsKey(step.goalId()))
                .collect(Collectors.toMap(VisionStepResponse::id, Function.identity()));
        return tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(task -> task.hiddenBy() == null && !task.hidden() && stepsById.containsKey(task.stepId()))
                .filter(task -> task.status() != WorkStatus.COMPLETED && task.status() != WorkStatus.PAUSED)
                .min(Comparator.comparing(TaskItemResponse::dueDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(task -> goalOrder(goalsById.get(stepsById.get(task.stepId()).goalId())))
                        .thenComparing(task -> Objects.requireNonNullElse(stepsById.get(task.stepId()).sequenceNumber(), 0))
                        .thenComparing(task -> order(task.sortOrder(), task.id())))
                .map(task -> {
                    Map<String, Object> first = new LinkedHashMap<>();
                    first.put("code", task.code());
                    first.put(TITLE, task.title());
                    putIfThere(first, "due_date", task.dueDate());
                    first.put("how", "add_to_today puts it into today's focus.");
                    return first;
                }).orElse(null);
    }

    private static long goalOrder(GoalResponse goal) {
        return order(goal.sortOrder(), goal.id());
    }

    private static long order(@Nullable Integer sortOrder, Long id) {
        return sortOrder == null ? id : sortOrder.longValue();
    }

    /** FR-148-06: that there is a draft, never what is in it. */
    @Nullable
    private Map<String, Object> draft(Long dreamId) {
        return drafts.inProgress().stream().filter(draft -> dreamId.equals(draft.dreamId())).findFirst().map(draft -> {
            Map<String, Object> found = new LinkedHashMap<>();
            found.put("new_items", draft.newItems());
            found.put("kept_until", LocalDate.ofInstant(draft.expiresAt(), support.zone()).toString());
            found.put("note", "An unfinished Build my plan draft. Its items are not in the plan yet: the user adds them in the app.");
            found.put("open_in_vms", support.frontendUrl() + "/dreams/" + dreamId + "/build");
            return found;
        }).orElse(null);
    }

    // ------------------------------------------------------------------ nothing needed for now

    /** FR-148-08, FR-148-10: saves only a row that really changes, so the other keeps its day. */
    Checklist update(Long dreamId, NothingNeededFields fields) {
        PlanStatusResponse now = planStatus.statusFor(dreamId);
        apply(dreamId, stage(now, RESOURCES), Boolean.TRUE.equals(fields.resourcesNothingNeeded()), fields.resourcesNote());
        apply(dreamId, stage(now, PEOPLE), Boolean.TRUE.equals(fields.peopleNothingNeeded()), fields.peopleNote());
        return read(dreamId);
    }

    private void apply(Long dreamId, Stage row, boolean wanted, @Nullable String sentNote) {
        String note = sentNote == null || sentNote.isBlank() ? null : sentNote.strip();
        if (!wanted) {
            if (marked(row)) {
                planStatus.clearNothingNeeded(dreamId, row.key());
            } else if (note != null) {
                String name = row.key().toLowerCase(Locale.ROOT);
                throw new McpToolException(name + "_note is kept only with " + name + "_nothing_needed true.");
            }
            return;
        }
        if (PlanStatusResponse.DONE.equals(row.state())) {
            throw new McpToolException("\"" + row.label() + "\" is already done: " + row.detail() + " Nothing needed is only for a row that is to do.");
        }
        if (!marked(row) || !Objects.equals(note, row.nothingNeededNote())) {
            planStatus.chooseNothingNeeded(dreamId, support.valid(new PlanNothingNeededRequest(row.key(), note)));
        }
    }

    /** FR-148-11: the action of V73, now with the same checks. */
    Checklist mark(Long dreamId, String row, @Nullable String note) {
        apply(dreamId, stage(planStatus.statusFor(dreamId), rowKey(row)), true, note);
        return read(dreamId);
    }

    /** FR-148-11: says so when there is nothing to take back. */
    Checklist clear(Long dreamId, String row) {
        Stage stage = stage(planStatus.statusFor(dreamId), rowKey(row));
        if (!marked(stage)) {
            throw new McpToolException("\"" + stage.label() + "\" is not marked as nothing needed.");
        }
        planStatus.clearNothingNeeded(dreamId, stage.key());
        return read(dreamId);
    }

    private static String rowKey(String row) {
        String key = row.strip().toUpperCase(Locale.ROOT);
        if (!RESOURCES.equals(key) && !PEOPLE.equals(key)) {
            throw new McpToolException("row must be RESOURCES or PEOPLE. The other rows are done only by what is in the plan.");
        }
        return key;
    }

    // ------------------------------------------------------------------ early warnings

    /** FR-148-21, FR-148-22. */
    Map<String, Object> warnings(Long dreamId) {
        List<Map<String, Object>> rows = earlyWarnings.ofDream(dreamId).stream()
                .filter(warning -> SHOWN_KINDS.contains(warning.kind())).map(this::warning).toList();
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("warnings", rows);
        answer.put("note", "Warnings about money, costs and My situation are never part of this answer: the user sees those, if any, on the "
                + "Plan checklist in the app.");
        return answer;
    }

    private Map<String, Object> warning(EarlyWarningResponse warning) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("warning", warning.kind().name());
        row.put("hidden", warning.hidden());
        row.put("count", warning.count());
        switch (warning.kind()) {
            case HOURS -> {
                row.put("what", "Weeks that hold more hours than the user has.");
                putIfThere(row, "first_week", warning.on());
                row.put("how", "Move dates with update_step or shift_dates, or lower estimated_hours.");
            }
            case TOP_GAP -> {
                row.put("what", "Top gaps that still need a next action, a date or a way to cover them.");
                row.put("how", "run_action on kind self_assessment: set_next_action or cover.");
            }
            default -> {
                row.put("what", "Open obstacles with nobody and nothing to help.");
                row.put("how", "link_helper, or add_helper with obstacle_id.");
            }
        }
        List<Map<String, Object>> items = warning.items().stream().limit(McpArgs.MAX_LIST)
                .map(item -> Map.<String, Object>of("id", item.id(), TITLE, item.title())).toList();
        if (!items.isEmpty()) {
            row.put("items", items);
        }
        return row;
    }

    Map<String, Object> hideWarning(Long dreamId, EarlyWarningKind kind, boolean hidden) {
        EarlyWarningResponse warning = earlyWarnings.ofDream(dreamId).stream()
                .filter(found -> SHOWN_KINDS.contains(kind) && found.kind() == kind).findFirst()
                .orElseThrow(() -> new McpToolException("This dream has no such warning now. See the view warnings."));
        earlyWarnings.hide(dreamId, support.valid(new HideWarningRequest(kind, warning.figures(), hidden)));
        return warnings(dreamId);
    }

    private static void putIfThere(Map<String, Object> map, String key, @Nullable Object value) {
        if (value != null) {
            map.put(key, value instanceof LocalDate ? value.toString() : value);
        }
    }
}
