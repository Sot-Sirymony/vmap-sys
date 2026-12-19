package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpTool.read;
import static com.visionmapping.service.connector.mcp.McpTool.write;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.visionmapping.dto.request.ReviewRequest;
import com.visionmapping.dto.response.DailyPlanResponse;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.service.DailyPlanService;
import com.visionmapping.service.FollowUpsDueService;
import com.visionmapping.service.ReviewRhythmService;
import com.visionmapping.service.ReviewService;
import com.visionmapping.service.support.ArchiveFilter;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;

/**
 * V73 phase 2 (FR-73-11 to 14): the day's rhythm. Set today's focus in one
 * call, see what fell behind with the tool that fixes each item, and close
 * the day: the daily review under {@code plan.write}, and the reflection and
 * gratitude parts only with {@code reflections} and the person's AI consent.
 */
@Component
@RequiredArgsConstructor
public class McpDayTools implements McpToolProvider {

    static final String CLOSE_DAY = "close_day";
    private static final List<String> REVIEW_PARTS = List.of("summary", "completed", "delayed", "blocked", "lessons", "next_actions");
    private static final List<String> REFLECTION_PARTS = List.of("applied", "lesson", "what_happened");

    private final McpSupport support;
    private final McpCatalog catalog;
    private final DailyPlanService dailyPlan;
    private final ReviewService reviews;
    private final ReviewRhythmService rhythms;
    private final FollowUpsDueService followUpsDue;

    @Override
    public int order() {
        return 45;
    }

    @Override
    public List<McpTool> tools() {
        return List.of(
                write("set_today", "Set today's focus",
                        "Replaces today's Focus with up to three steps or tasks, in this order. An empty list clears it. "
                                + "Ask the user before calling.",
                        schema(Map.of("items", McpArgs.arrayProp("Step or task codes in order, such as T-004 or S-007.",
                                        McpCoreTools.MAX_FOCUS, Map.of("type", "string")),
                                "date", prop("string", "Optional day, " + McpCoreTools.DATE + " Default today.")), List.of("items")),
                        this::setToday),
                write(CLOSE_DAY, "Close the day",
                        "Saves the day's review (what got done, what slipped, what is blocked, lessons, next actions). "
                                + "applied, lesson and what_happened go to the Daily Log and grateful_for to the gratitude "
                                + "journal: those parts are private reflections and need the reflections permission and the "
                                + "user's AI consent. Ask the user before calling, and send only what they said.",
                        schema(closeDayProperties(), List.of()), this::closeDay));
    }

    private static Map<String, Object> closeDayProperties() {
        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("date", prop("string", "Optional day, " + McpCoreTools.DATE + " Default today."));
        properties.put("summary", prop("string", "How the day went, in a sentence or two."));
        properties.put("completed", prop("string", "What got done."));
        properties.put("delayed", prop("string", "What slipped."));
        properties.put("blocked", prop("string", "What is blocked."));
        properties.put("lessons", prop("string", "Lessons for the review."));
        properties.put("next_actions", prop("string", "The next actions for tomorrow."));
        properties.put("applied", McpArgs.enumProp("Private reflection: did the user put today's lesson into practice?",
                List.of("YES", "PARTLY", "NO")));
        properties.put("lesson", prop("string", "Private reflection: the day's lesson, for the Daily Log."));
        properties.put("what_happened", prop("string", "Private reflection: what happened, for the Daily Log."));
        properties.put("grateful_for", prop("string", "Private reflection: something the user is grateful for."));
        return properties;
    }

    // ------------------------------------------------------------------ set_today

    private Object setToday(JsonNode args) {
        LocalDate date = Objects.requireNonNullElse(optionalDate(args, "date"), support.today());
        JsonNode list = args.path("items");
        if (!list.isArray()) {
            throw new McpToolException("items must be a list of step or task codes; send an empty list to clear today's focus.");
        }
        if (list.size() > McpCoreTools.MAX_FOCUS) {
            throw new McpToolException("Today's focus holds at most three items. Ask the user which three to keep.");
        }
        List<DailyPlanResponse.ItemRef> focus = new ArrayList<>();
        List<Map<String, Object>> items = new ArrayList<>();
        for (JsonNode node : list) {
            String code = node.asText("").strip().toUpperCase(Locale.ROOT);
            DailyPlanResponse.ItemRef ref;
            if (code.startsWith("T-")) {
                TaskItemResponse task = support.resolveTask(code);
                ref = new DailyPlanResponse.ItemRef(DailyPlanResponse.Kind.TASK, task.id(), null);
                items.add(support.taskSummary(task));
            } else if (code.startsWith("S-")) {
                VisionStepResponse step = support.resolveStep(code);
                ref = new DailyPlanResponse.ItemRef(DailyPlanResponse.Kind.STEP, step.id(), null);
                items.add(support.stepSummary(step));
            } else {
                throw new McpToolException("Only steps (S-) and tasks (T-) go into today's focus.");
            }
            if (focus.stream().noneMatch(existing -> existing.kind() == ref.kind() && existing.id().equals(ref.id()))) {
                focus.add(ref);
            }
        }
        dailyPlan.saveFocus(date, focus);
        for (DailyPlanResponse.ItemRef ref : focus) {
            support.recordChange("set_today", ref.kind().name(), ref.id(), null, "focused", null, null);
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("date", date.toString());
        answer.put("focus", items);
        answer.put("open_in_vms", support.frontendUrl() + "/today");
        return answer;
    }

    // ------------------------------------------------------------------ catch_up

    /**
     * FR-73-10: what fell behind, served as get_insight's catch_up view so the
     * tool list stays under 55 (NFR-73-02).
     */
    Object catchUp(JsonNode args) {
        DailyPlanResponse plan = dailyPlan.planFor(support.today(), support.zoneName());
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("late", withNextTools(support.planItems(plan.late())));
        answer.put("stuck", withNextTools(plan.groups() == null ? List.of() : support.planItems(plan.groups().stuck())));
        answer.put("reviews_due", rhythms.due());
        answer.put("follow_ups_due", followUpsDue.due());
        answer.put("how_to_help", "Take one item at a time. For each, ask the user: do it today (set_today), give it a new "
                + "date (update_task or update_step), mark what blocks it (run_action mark_blocked), or let it go "
                + "(archive_item). Answer a follow-up with run_action answer on kind follow_up.");
        answer.put("open_in_vms", support.frontendUrl() + "/today");
        return answer;
    }

    private static List<Map<String, Object>> withNextTools(List<Map<String, Object>> items) {
        return items.stream().map(item -> {
            Map<String, Object> withTools = new LinkedHashMap<>(item);
            boolean task = "TASK".equals(item.get("kind"));
            withTools.put("next_tools", List.of("set_today", task ? "update_task" : "update_step", "run_action mark_blocked",
                    "archive_item"));
            return withTools;
        }).toList();
    }

    // ------------------------------------------------------------------ close_day

    private Object closeDay(JsonNode args) {
        LocalDate date = Objects.requireNonNullElse(optionalDate(args, "date"), support.today());
        boolean anyReview = REVIEW_PARTS.stream().anyMatch(part -> optionalText(args, part) != null);
        boolean anyReflection = REFLECTION_PARTS.stream().anyMatch(part -> optionalText(args, part) != null);
        String gratefulFor = optionalText(args, "grateful_for");
        if (!anyReview && !anyReflection && gratefulFor == null) {
            throw new McpToolException("Nothing to save. Ask the user how the day went, then send what they said.");
        }
        // Check every part before saving any, so the day is never half closed.
        if (anyReflection) {
            catalog.requireAccess(catalog.kind("daily_log"), true);
        }
        if (gratefulFor != null) {
            catalog.requireAccess(catalog.kind("gratitude"), true);
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("date", date.toString());
        if (anyReview) {
            answer.put("review", saveDailyReview(date, args));
        }
        if (anyReflection) {
            ObjectNode fields = JsonNodeFactory.instance.objectNode();
            putIfSent(fields, args, "applied", "applied");
            putIfSent(fields, args, "lesson", "lesson");
            putIfSent(fields, args, "what_happened", "what_happened");
            catalog.update(CLOSE_DAY, catalog.kind("daily_log"), date.toEpochDay(), fields);
            answer.put("daily_log", "saved");
        }
        if (gratefulFor != null) {
            ObjectNode fields = JsonNodeFactory.instance.objectNode();
            fields.put("category", "OTHER");
            fields.put("description", gratefulFor);
            catalog.add(CLOSE_DAY, catalog.kind("gratitude"), null, fields);
            answer.put("gratitude", "saved");
        }
        answer.put("open_in_vms", support.frontendUrl() + "/today");
        return answer;
    }

    private static void putIfSent(ObjectNode fields, JsonNode args, String argument, String field) {
        String value = optionalText(args, argument);
        if (value != null) {
            fields.put(field, value);
        }
    }

    private Map<String, Object> saveDailyReview(LocalDate date, JsonNode args) {
        ReviewResponse existing = reviews.listReviews(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(review -> review.reviewType() == ReviewType.DAILY && review.reviewDate() != null
                        && review.reviewDate().toLocalDate().equals(date))
                .findFirst().orElse(null);
        ReviewResponse saved;
        if (existing == null) {
            saved = reviews.createReview(new ReviewRequest(ReviewType.DAILY, date.atTime(java.time.LocalTime.NOON),
                    null, null, null,
                    optionalText(args, "summary"), optionalText(args, "completed"), optionalText(args, "delayed"),
                    optionalText(args, "blocked"), optionalText(args, "lessons"), optionalText(args, "next_actions"),
                    null, null, null, null, null, null, null, null, null, null, null, null));
            support.recordAdded(CLOSE_DAY, McpKind.REVIEW, saved);
        } else {
            saved = reviews.updateReview(existing.id(), updated(existing, args));
            support.recordChange(CLOSE_DAY, McpKind.REVIEW.name(), saved.id(), null, "closed", null, null);
        }
        return support.summary(McpKind.REVIEW, saved);
    }

    /** The day's review with only the parts sent changed; every other answer is kept. */
    private static ReviewRequest updated(ReviewResponse review, JsonNode args) {
        return new ReviewRequest(review.reviewType(), review.reviewDate(), review.letterRank(), review.relatedVisionAreaId(),
                review.relatedDreamId(),
                or(args, "summary", review.summary()), or(args, "completed", review.completedTasks()),
                or(args, "delayed", review.delayedTasks()), or(args, "blocked", review.blockedTasks()),
                or(args, "lessons", review.lessonsLearned()), or(args, "next_actions", review.nextActions()),
                review.diligenceClearVision(), review.diligenceWorkedPlan(), review.diligenceUsedLeverage(),
                review.diligencePriorityFirst(), review.diligenceSmarterRoute(), review.diligenceRightlyPlanned(),
                review.diligenceRightlyPerformed(), review.diligenceExpeditious(), review.diligenceEfficient(),
                review.diligenceQualityOutcome(), review.diligenceNote(), null, review.weekStart(), review.topVerseId(),
                review.nextWeekFocus());
    }

    @Nullable
    private static String or(JsonNode args, String argument, @Nullable String kept) {
        String sent = optionalText(args, argument);
        return sent != null ? sent : kept;
    }
}
