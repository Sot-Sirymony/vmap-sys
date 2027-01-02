package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;

import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.dto.response.DreamClarityResponse;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.GrowthResponses;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.entity.SecurityEvent;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.repository.SecurityEventRepository;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.service.CommunicationSupportService;
import com.visionmapping.service.DailyLogService;
import com.visionmapping.service.DreamClarity;
import com.visionmapping.service.DreamClarityService;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.GrowthLogService;
import com.visionmapping.service.GrowthSettingsService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.ObstacleSupportService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.TopThreeService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V74 (FR-74-04 to 07, FR-74-17, FR-74-21, FR-74-31, FR-74-37, FR-74-53): the
 * read views V74 adds to {@code get_insight}. Every check and match calls the
 * app's own rules (BR-74-02, NFR-74-06); nothing here changes data.
 */
@Component
@RequiredArgsConstructor
@SuppressWarnings("java:S107")
public class McpViews {

    static final String PASS = "pass";
    static final String WARN = "warn";
    static final String FAIL = "fail";
    /** FR-74-21, Q-74-04: a gap this long between calls starts a new visit. */
    static final Duration VISIT_GAP = Duration.ofHours(6);
    static final int MAX_CALENDAR_DAYS = 400;
    static final int EVENTS_LOOKED_AT = 500;
    /** FR-74-32: the life areas a verse can carry (V67). */
    static final List<String> WISDOM_LIFE_AREAS = List.of("Work", "Money", "Relationships", "Character", "Faith");
    /** The CLAUDE.md coaching questions for each part of a dream that is not yet clear. */
    static final Map<DreamClarity.Part, String> DREAM_QUESTIONS = Map.of(
            DreamClarity.Part.TITLE, "What exactly do you want to achieve?",
            DreamClarity.Part.WHY_IMPORTANT, "Why is this important?",
            DreamClarity.Part.SUCCESS_DEFINITION, "What will success look like?",
            DreamClarity.Part.TARGET_DATE, "When do you want to achieve it?",
            DreamClarity.Part.PRIORITY, "How important is this dream to you now?");

    private final McpSupport support;
    private final DreamService dreams;
    private final GoalService goals;
    private final VisionStepService steps;
    private final TaskItemService tasks;
    private final ObstacleService obstacles;
    private final DreamClarityService clarity;
    private final ObstacleSupportService obstacleSupport;
    private final CommunicationSupportService communicationSupport;
    private final GrowthLogService growthLog;
    private final GrowthSettingsService growthSettings;
    private final DailyLogService dailyLog;
    private final TopThreeService topThree;
    private final ConnectorChangeRepository changes;
    private final SecurityEventRepository securityEvents;
    private final McpCatalogGrowthKinds growthKinds;
    private final EntityLookup lookup;

    // --------------------------------------------------------------- check_item

    /** FR-74-04, FR-74-05: the app's checks on one item, or on a dream not saved yet. */
    public Object checkItem(JsonNode args) {
        JsonNode draft = args.path("draft");
        if (draft.isObject()) {
            return checkDraft(draft);
        }
        String code = optionalText(args, "id");
        if (code == null) {
            throw new McpToolException("Give id (a D-, G-, S- or T- code), or draft with a dream's fields.");
        }
        McpRecords.Found found = support.records().findByCode(code);
        Long id = support.records().id(found.record());
        List<Map<String, Object>> checks = switch (found.kind()) {
            case DREAM -> dreamChecks(id);
            case GOAL -> goalChecks((GoalResponse) found.record());
            case STEP -> stepChecks((VisionStepResponse) found.record());
            case TASK -> taskChecks((TaskItemResponse) found.record());
            default -> throw new McpToolException("check_item checks dreams, goals, steps and tasks.");
        };
        return checkAnswer(support.records().code(found.record()), found.kind().label(), checks);
    }

    private Map<String, Object> checkAnswer(String item, String kind, List<Map<String, Object>> checks) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("item", item);
        answer.put("kind", kind);
        long failed = checks.stream().filter(check -> FAIL.equals(check.get("result"))).count();
        long warned = checks.stream().filter(check -> WARN.equals(check.get("result"))).count();
        answer.put("verdict", failed > 0 ? FAIL : warned > 0 ? WARN : PASS);
        answer.put("checks", checks);
        List<String> questions = checks.stream().map(check -> (String) check.get("ask")).filter(Objects::nonNull).toList();
        if (!questions.isEmpty()) {
            answer.put("ask_the_user", questions);
        }
        return answer;
    }

    private Map<String, Object> checkDraft(JsonNode draft) {
        String kind = Objects.requireNonNullElse(optionalText(draft, "kind"), "dream").toLowerCase(Locale.ROOT);
        if (!"dream".equals(kind)) {
            throw new McpToolException("A draft can be checked for a dream only. Save goals, steps and tasks first.");
        }
        List<DreamClarity.PartState> parts = DreamClarity.check(optionalText(draft, "title"), optionalText(draft, "why_important"),
                optionalText(draft, "success_definition"), optionalDate(draft, "target_date"),
                optionalEnum(draft, "priority", Priority.class), support.today());
        List<Map<String, Object>> checks = parts.stream()
                .map(part -> dreamCheck(part.part().name(), part.state().name())).toList();
        Map<String, Object> answer = checkAnswer("(not saved)", "dream", checks);
        answer.put("note", "Nothing was saved.");
        return answer;
    }

    private List<Map<String, Object>> dreamChecks(Long dreamId) {
        DreamClarityResponse response = clarity.clarity(dreamId);
        List<Map<String, Object>> checks = new ArrayList<>();
        response.parts().forEach(part -> checks.add(dreamCheck(part.part(), part.state())));
        long dreamGoals = goals.listGoals(ArchiveFilter.ACTIVE_ONLY).stream().filter(goal -> dreamId.equals(goal.dreamId())).count();
        checks.add(dreamGoals == 0 ? check("has goals", WARN, "The dream has no goals yet.", "What results would show this dream is on its way?")
                : check("has goals", PASS, dreamGoals + " goals.", null));
        return checks;
    }

    private static Map<String, Object> dreamCheck(String partName, String state) {
        DreamClarity.Part part = DreamClarity.Part.valueOf(partName);
        String result = switch (state) {
            case "CLEAR" -> PASS;
            case "MISSING" -> FAIL;
            default -> WARN;
        };
        String label = partName.toLowerCase(Locale.ROOT).replace('_', ' ');
        return PASS.equals(result) ? check(label, PASS, "Clear.", null)
                : check(label, result, DreamClarity.HINTS.get(part), DREAM_QUESTIONS.get(part));
    }

    private List<Map<String, Object>> goalChecks(GoalResponse goal) {
        List<Map<String, Object>> checks = new ArrayList<>();
        List<VisionStepResponse> goalSteps = steps.listSteps(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(step -> goal.id().equals(step.goalId())).toList();
        checks.add(goalSteps.isEmpty() ? check("has steps", FAIL, "The goal has no steps.", "What steps are required, and which comes first?")
                : check("has steps", PASS, goalSteps.size() + " steps.", null));
        long open = goalSteps.stream().filter(step -> step.status() != WorkStatus.COMPLETED).count();
        if (goal.status() == WorkStatus.COMPLETED && open > 0) {
            checks.add(check("completion", FAIL, "Marked completed while " + open + " steps are open (CLAUDE.md rule 8).", null));
        } else if (!goalSteps.isEmpty() && open == 0 && goal.status() != WorkStatus.COMPLETED) {
            checks.add(check("completion", WARN, "Every step is completed: suggest marking the goal completed.", null));
        }
        checks.add(lateCheck(goal.targetDate(), goal.status()));
        List<GrowthResponses.GoalGapResponse> gaps = growthLog.gaps(goal.id()).stream().filter(gap -> gap.closedAt() == null).toList();
        long needSource = gaps.stream().filter(GrowthResponses.GoalGapResponse::sourceNeeded).count();
        if (needSource > 0) {
            checks.add(check("source needed", WARN, needSource + " open gaps have no source yet.", "Who or what could supply what is missing?"));
        }
        return checks;
    }

    private List<Map<String, Object>> stepChecks(VisionStepResponse step) {
        List<Map<String, Object>> checks = new ArrayList<>();
        long stepTasks = tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).stream().filter(task -> step.id().equals(task.stepId())).count();
        if (step.complex()) {
            checks.add(stepTasks == 0 ? check("complex step has tasks", FAIL, "A complex step needs at least one task (rule 7).",
                    "What small actions would finish this step?") : check("complex step has tasks", PASS, stepTasks + " tasks.", null));
        }
        GoalResponse goal = goals.getGoal(step.goalId());
        if (step.startDate() != null && goal.startDate() != null && step.startDate().isBefore(goal.startDate())) {
            checks.add(check("dates inside the goal", WARN, "Starts before its goal starts.", null));
        } else if (step.targetDate() != null && goal.targetDate() != null && step.targetDate().isAfter(goal.targetDate())) {
            checks.add(check("dates inside the goal", WARN, "Ends after its goal's target date.", null));
        } else {
            checks.add(check("dates inside the goal", PASS, "Inside the goal's dates.", null));
        }
        checks.add(lateCheck(step.targetDate(), step.status()));
        if (step.status() == WorkStatus.BLOCKED && openObstacles(null, step.id()).isEmpty()) {
            checks.add(check("blocker recorded", WARN, "Blocked with no open obstacle.", "What is missing: knowledge, skill, time, money, a decision, a partner or motivation?"));
        }
        return checks;
    }

    private List<Map<String, Object>> taskChecks(TaskItemResponse task) {
        List<Map<String, Object>> checks = new ArrayList<>();
        checks.add(blank(task.owner()) ? check("owner", FAIL, "A task needs an owner (rule 5).", "Who will do it?")
                : check("owner", PASS, task.owner(), null));
        checks.add(task.dueDate() == null ? check("due date", FAIL, "A task needs a due date (rule 5).", "When is it due?")
                : check("due date", PASS, task.dueDate().toString(), null));
        if (task.status() == WorkStatus.BLOCKED) {
            checks.add(blank(task.blockerReason()) ? check("blocker reason", FAIL, "A blocked task needs a reason (rule 6).",
                    "What is blocking it?") : check("blocker reason", PASS, task.blockerReason(), null));
            if (openObstacles(task.id(), null).isEmpty()) {
                checks.add(check("blocker recorded", WARN, "Blocked with no open obstacle.",
                        "What is missing: knowledge, skill, time, money, a decision, a partner or motivation?"));
            }
        }
        checks.add(lateCheck(task.dueDate(), task.status()));
        return checks;
    }

    private Map<String, Object> lateCheck(@Nullable LocalDate date, WorkStatus status) {
        boolean late = date != null && date.isBefore(support.today()) && status != WorkStatus.COMPLETED;
        return late ? check("on time", WARN, "Past its date (" + date + ") and not completed (rule 9).", "Is the date still right?")
                : check("on time", PASS, date == null ? "No date." : "On time.", null);
    }

    private static Map<String, Object> check(String name, String result, @Nullable String why, @Nullable String ask) {
        Map<String, Object> check = new LinkedHashMap<>();
        check.put("check", name);
        check.put("result", result);
        if (why != null) {
            check.put("why", why);
        }
        if (ask != null) {
            check.put("ask", ask);
        }
        return check;
    }

    private static boolean blank(@Nullable String text) {
        return text == null || text.isBlank();
    }

    private List<ObstacleResponse> openObstacles(@Nullable Long taskId, @Nullable Long stepId) {
        return obstacles.listObstacles(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(obstacle -> obstacle.status() == ObstacleStatus.OPEN || obstacle.status() == ObstacleStatus.IN_PROGRESS)
                .filter(obstacle -> (taskId != null && taskId.equals(obstacle.relatedTaskId()))
                        || (stepId != null && stepId.equals(obstacle.relatedStepId())))
                .toList();
    }

    // ------------------------------------------------------- support and order

    /** FR-74-06: the support type the app suggests for what is missing, and the user's matching helpers and partners. */
    public Object supportMatch(JsonNode args) {
        ObstacleType type = optionalEnum(args, "type", ObstacleType.class);
        ObstacleResponse obstacle = null;
        String ref = optionalText(args, "id");
        if (ref != null) {
            Long id = McpArgs.parseId(ref);
            if (id != null) {
                obstacle = obstacles.getObstacle(id);
            } else {
                McpRecords.Found found = support.records().findByCode(ref);
                Long itemId = support.records().id(found.record());
                List<ObstacleResponse> open = found.kind() == McpKind.TASK ? openObstacles(itemId, null)
                        : found.kind() == McpKind.STEP ? openObstacles(null, itemId) : List.of();
                obstacle = open.isEmpty() ? null : open.get(0);
            }
        }
        if (type == null && obstacle != null) {
            type = obstacle.obstacleType();
        }
        if (type == null) {
            throw new McpToolException("Give type (what is missing: " + String.join(", ", McpArgs.names(ObstacleType.values()))
                    + "), or the id of an obstacle, or a blocked task or step with an open obstacle.");
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("missing", type.name());
        if (obstacle != null) {
            answer.put("obstacle", support.obstacleSummary(obstacle));
        }
        answer.put("partners", obstacleSupport.partnerMatches(type));
        answer.put("helpers", obstacleSupport.helperMatches(type, obstacle == null ? null : obstacle.id(), null));
        answer.put("next", "Offer the best match. Ask them with run_action ask_for_help on kind obstacle, or only link_helper to the obstacle.");
        return answer;
    }

    /** FR-74-07: what to unblock first, which draft to send first and which follow-ups are due, in the app's order. */
    public Object priorities(JsonNode args) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("obstacles", obstacleSupport.priority());
        answer.put("drafts_to_send", communicationSupport.draftPriority());
        answer.put("follow_ups_due", communicationSupport.followUpDue());
        return answer;
    }

    // ------------------------------------------------------------ what changed

    /** FR-74-21: what changed in the plan since a day, or since the last visit, from the app and from Claude. */
    public Object changesSince(JsonNode args) {
        ZoneId zone = support.zone();
        String sinceText = Objects.requireNonNullElse(optionalText(args, "since"), "last_visit");
        Instant since;
        if ("last_visit".equalsIgnoreCase(sinceText)) {
            since = lastVisit();
        } else {
            LocalDate day = optionalDate(args, "since");
            if (day == null) {
                throw new McpToolException("since must be a date, YYYY-MM-DD, or last_visit.");
            }
            since = day.atStartOfDay(zone).toInstant();
        }
        LocalDate today = support.today();
        List<TaskItemResponse> allTasks = tasks.listTasks(ArchiveFilter.ACTIVE_ONLY);
        List<VisionStepResponse> allSteps = steps.listSteps(ArchiveFilter.ACTIVE_ONLY);
        List<GoalResponse> allGoals = goals.listGoals(ArchiveFilter.ACTIVE_ONLY);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("since", since.atZone(zone).toLocalDateTime().withNano(0).toString());
        List<Map<String, Object>> added = new ArrayList<>();
        allGoals.stream().filter(goal -> after(goal.createdAt(), since)).map(support::goalSummary).forEach(added::add);
        allSteps.stream().filter(step -> after(step.createdAt(), since)).map(support::stepSummary).forEach(added::add);
        allTasks.stream().filter(task -> after(task.createdAt(), since)).map(support::taskSummary).forEach(added::add);
        answer.put("added", McpArgs.capped("items", added).get("items"));
        List<Map<String, Object>> done = new ArrayList<>();
        allSteps.stream().filter(step -> step.status() == WorkStatus.COMPLETED && after(step.updatedAt(), since))
                .map(support::stepSummary).forEach(done::add);
        allTasks.stream().filter(task -> task.status() == WorkStatus.COMPLETED && after(task.updatedAt(), since))
                .map(support::taskSummary).forEach(done::add);
        answer.put("done", McpArgs.capped("items", done).get("items"));
        List<Map<String, Object>> blocked = new ArrayList<>();
        allSteps.stream().filter(step -> step.status() == WorkStatus.BLOCKED && after(step.updatedAt(), since))
                .map(support::stepSummary).forEach(blocked::add);
        allTasks.stream().filter(task -> task.status() == WorkStatus.BLOCKED && after(task.updatedAt(), since))
                .map(support::taskSummary).forEach(blocked::add);
        answer.put("newly_blocked", blocked);
        LocalDate sinceDay = since.atZone(zone).toLocalDate();
        List<Map<String, Object>> late = allTasks.stream()
                .filter(task -> task.dueDate() != null && task.status() != WorkStatus.COMPLETED
                        && task.dueDate().isBefore(today) && !task.dueDate().isBefore(sinceDay))
                .map(support::taskSummary).toList();
        answer.put("became_late", late);
        answer.put("follow_ups_due", communicationSupport.followUpDue());
        GrowthResponses.PassionCheckResponse passion = growthLog.passion();
        if (passion.revisitPrompt()) {
            answer.put("revisit_your_why", "Two low passion checks in a row: reread why \"" + passion.currentDreamTitle()
                    + "\" matters with the user.");
        }
        long sourceNeeded = growthLog.gaps(null).stream().filter(gap -> gap.closedAt() == null && gap.sourceNeeded()).count();
        if (sourceNeeded > 0) {
            answer.put("gaps_source_needed", sourceNeeded);
        }
        List<ConnectorChange> byClaude = changes.findByUserIdAndChangedAtAfterOrderByChangedAtDescIdDesc(lookup.userId(), since,
                PageRequest.of(0, McpArgs.MAX_LIST));
        answer.put("changed_by_claude", byClaude.stream().map(change -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("tool", change.getTool());
            row.put("item", Objects.requireNonNullElse(change.getRecordCode(), change.getRecordKind() + " " + change.getRecordId()));
            row.put("action", change.getAction());
            return row;
        }).toList());
        return answer;
    }

    /** Q-74-04: the last connector call before a gap of six hours; a week ago when there is none. */
    Instant lastVisit() {
        Instant now = support.clock().instant();
        Instant cutoff = now.minus(VISIT_GAP);
        return securityEvents.findAboutUser(lookup.userId(), PageRequest.of(0, EVENTS_LOOKED_AT)).stream()
                .filter(event -> event.getEventType() == SecurityEventType.CONNECTOR_TOOL_CALLED)
                .map(SecurityEvent::getOccurredAt)
                .filter(at -> at.isBefore(cutoff))
                .findFirst()
                .orElse(now.minus(Duration.ofDays(7)));
    }

    private static boolean after(@Nullable Instant at, Instant since) {
        return at != null && !at.isBefore(since);
    }

    // ----------------------------------------------------------------- calendar

    /** One dated item, for the calendar view and the .ics file (FR-74-17, FR-74-18). */
    public record CalendarItem(LocalDate date, String what, String kind, Long id, String code, String title, String link) {
    }

    /** FR-74-17: every dated item in a window, oldest first. */
    public Object calendar(JsonNode args) {
        List<CalendarItem> items = calendarItems(args);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("items", items.stream().limit(McpArgs.MAX_LIST * 4L).toList());
        answer.put("count", items.size());
        answer.put("next", "Offer to add these to the user's calendar with their calendar connector, or call export_file with "
                + "what calendar for an .ics file.");
        return answer;
    }

    public List<CalendarItem> calendarItems(JsonNode args) {
        LocalDate from = Objects.requireNonNullElse(optionalDate(args, "from"), support.today());
        LocalDate to = Objects.requireNonNullElse(optionalDate(args, "to"), from.plusDays(13));
        if (to.isBefore(from) || from.plusDays(MAX_CALENDAR_DAYS).isBefore(to)) {
            throw new McpToolException("to must be on or after from, and at most " + MAX_CALENDAR_DAYS + " days later.");
        }
        Long dreamId = optionalText(args, "dream") == null ? null : support.resolveDream(optionalText(args, "dream")).id();
        List<GoalResponse> allGoals = goals.listGoals(ArchiveFilter.ACTIVE_ONLY);
        Map<Long, Long> goalDream = allGoals.stream().collect(Collectors.toMap(GoalResponse::id, GoalResponse::dreamId, (a, b) -> a));
        List<VisionStepResponse> allSteps = steps.listSteps(ArchiveFilter.ACTIVE_ONLY);
        Map<Long, Long> stepDream = new LinkedHashMap<>();
        allSteps.forEach(step -> stepDream.put(step.id(), goalDream.get(step.goalId())));
        String app = support.frontendUrl();
        List<CalendarItem> items = new ArrayList<>();
        Function<LocalDate, Boolean> inside = date -> date != null && !date.isBefore(from) && !date.isAfter(to);
        for (DreamResponse dream : dreams.listDreams(ArchiveFilter.ACTIVE_ONLY)) {
            if ((dreamId == null || dreamId.equals(dream.id())) && inside.apply(dream.targetDate())) {
                items.add(new CalendarItem(dream.targetDate(), "dream target", "dream", dream.id(), dream.code(), dream.title(),
                        app + McpKind.DREAM.path(dream.id())));
            }
        }
        for (GoalResponse goal : allGoals) {
            if ((dreamId == null || dreamId.equals(goal.dreamId())) && inside.apply(goal.targetDate())) {
                items.add(new CalendarItem(goal.targetDate(), "goal target", "goal", goal.id(), goal.code(), goal.title(),
                        app + McpKind.GOAL.path(goal.id())));
            }
        }
        for (VisionStepResponse step : allSteps) {
            if (step.status() == WorkStatus.COMPLETED || (dreamId != null && !dreamId.equals(stepDream.get(step.id())))) {
                continue;
            }
            if (inside.apply(step.startDate())) {
                items.add(new CalendarItem(step.startDate(), "step start", "step", step.id(), step.code(), step.title(),
                        app + McpKind.STEP.path(step.id())));
            }
            if (inside.apply(step.targetDate())) {
                items.add(new CalendarItem(step.targetDate(), "step target", "step", step.id(), step.code(), step.title(),
                        app + McpKind.STEP.path(step.id())));
            }
        }
        for (TaskItemResponse task : tasks.listTasks(ArchiveFilter.ACTIVE_ONLY)) {
            if (task.status() == WorkStatus.COMPLETED || (dreamId != null && !dreamId.equals(stepDream.get(task.stepId())))) {
                continue;
            }
            if (inside.apply(task.startDate())) {
                items.add(new CalendarItem(task.startDate(), "task start", "task", task.id(), task.code(), task.title(),
                        app + McpKind.TASK.path(task.id())));
            }
            if (inside.apply(task.dueDate())) {
                items.add(new CalendarItem(task.dueDate(), "task due", "task", task.id(), task.code(), task.title(),
                        app + McpKind.TASK.path(task.id())));
            }
        }
        if (dreamId == null) {
            for (Object each : support.records().list(McpKind.MESSAGE)) {
                CommunicationMessageResponse message = (CommunicationMessageResponse) each;
                if (inside.apply(message.followUpDate())) {
                    items.add(new CalendarItem(message.followUpDate(), "follow-up", "message", message.id(), null,
                            "Follow up: " + Objects.toString(message.subject(), "message"), app + McpKind.MESSAGE.path(message.id())));
                }
            }
        }
        items.sort(Comparator.comparing(CalendarItem::date).thenComparing(CalendarItem::kind).thenComparing(CalendarItem::id));
        return items;
    }

    /** FR-74-18: the items as an iCalendar file of all-day events; each UID is stable per item and date field. */
    public byte[] ics(List<CalendarItem> items) {
        StringBuilder ics = new StringBuilder();
        ics.append("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Vision Mapping//Plan//EN\r\nCALSCALE:GREGORIAN\r\n");
        String stamp = support.clock().instant().toString().replace("-", "").replace(":", "").replaceAll("\\.\\d+", "");
        for (CalendarItem item : items) {
            String day = item.date().toString().replace("-", "");
            String next = item.date().plusDays(1).toString().replace("-", "");
            ics.append("BEGIN:VEVENT\r\n")
                    .append("UID:vms-").append(item.kind()).append('-').append(item.id()).append('-')
                    .append(item.what().replace(' ', '-')).append("@visionmapping\r\n")
                    .append("DTSTAMP:").append(stamp).append("\r\n")
                    .append("DTSTART;VALUE=DATE:").append(day).append("\r\n")
                    .append("DTEND;VALUE=DATE:").append(next).append("\r\n")
                    .append("SUMMARY:").append(icsText((item.code() == null ? "" : item.code() + " ") + item.title()
                            + " (" + item.what() + ")")).append("\r\n")
                    .append("URL:").append(item.link()).append("\r\n")
                    .append("END:VEVENT\r\n");
        }
        ics.append("END:VCALENDAR\r\n");
        return ics.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }

    static String icsText(String text) {
        return text.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", " ").replace("\r", " ");
    }

    // ------------------------------------------------------------------ growth

    /** FR-74-31: the day's wisdom routine with no reflection text, the top three and the next dream step. */
    public Object dailyRoutine(JsonNode args) {
        LocalDate date = optionalDate(args, "date");
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("next_dream_step", dailyLog.nextDreamStep());
        answer.put("day", growthKinds.planParts(dailyLog.day(date)));
        answer.put("top_three", topThree.day(date));
        answer.put("save_with", "update_record kind daily_plan_parts (id = the date) for the verse action, reading and top "
                + "step; run_action kind top_three action rate for diligence. The evening reflection is the private daily_log kind.");
        return answer;
    }

    /** FR-74-37: the growth settings, read only. */
    public Object growthSettings(JsonNode args) {
        Map<String, Object> answer = new LinkedHashMap<>();
        boolean hidden = growthSettings.settings().hideWisdom();
        answer.put("hide_wisdom", hidden);
        answer.put("time_zone", support.zoneName());
        if (!hidden) {
            answer.put("wisdom_life_areas", WISDOM_LIFE_AREAS);
        }
        answer.put("note", hidden ? "Wisdom is hidden: do not offer verses or Proverbs."
                : "Settings and reminders are changed in the app, not by Claude.");
        return answer;
    }

    /** FR-74-53: hours planned and spent on each dream's tasks, from the tasks' own hours. */
    public Object timeCheck(JsonNode args) {
        Map<Long, Long> goalDream = goals.listGoals(ArchiveFilter.ACTIVE_ONLY).stream()
                .collect(Collectors.toMap(GoalResponse::id, GoalResponse::dreamId, (a, b) -> a));
        Map<Long, Long> stepDream = new LinkedHashMap<>();
        steps.listSteps(ArchiveFilter.ACTIVE_ONLY).forEach(step -> stepDream.put(step.id(), goalDream.get(step.goalId())));
        Map<Long, BigDecimal[]> hours = new LinkedHashMap<>();
        for (TaskItemResponse task : tasks.listTasks(ArchiveFilter.ACTIVE_ONLY)) {
            Long dreamId = stepDream.get(task.stepId());
            if (dreamId == null) {
                continue;
            }
            BigDecimal[] sums = hours.computeIfAbsent(dreamId, ignored -> new BigDecimal[] {BigDecimal.ZERO, BigDecimal.ZERO});
            sums[0] = sums[0].add(Objects.requireNonNullElse(task.estimatedHours(), BigDecimal.ZERO));
            sums[1] = sums[1].add(Objects.requireNonNullElse(task.actualHours(), BigDecimal.ZERO));
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        for (DreamResponse dream : dreams.listDreams(ArchiveFilter.ACTIVE_ONLY)) {
            BigDecimal[] sums = hours.get(dream.id());
            if (sums != null) {
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("dream", dream.code());
                row.put("title", dream.title());
                row.put("hours_planned", sums[0]);
                row.put("hours_spent", sums[1]);
                rows.add(row);
            }
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("dreams", rows);
        answer.put("note", "From each task's planned and spent hours. Vision Mapping has no weekly time log yet.");
        return answer;
    }
}
