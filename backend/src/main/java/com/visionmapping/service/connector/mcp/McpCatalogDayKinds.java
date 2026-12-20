package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredLong;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.NOT_UNDONE;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onKind;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.one;

import com.visionmapping.dto.request.FollowUpRequest;
import com.visionmapping.dto.request.GrowthRequests.PlannedWeekRequest;
import com.visionmapping.dto.request.ReviewRhythmRequest;
import com.visionmapping.dto.request.SnoozeRequest;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.entity.enums.FollowUpEventType;
import com.visionmapping.entity.enums.SnoozeRecordType;
import com.visionmapping.service.CoachCommentService;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.FollowUpService;
import com.visionmapping.service.FollowUpUndoService;
import com.visionmapping.service.FollowUpsDueService;
import com.visionmapping.service.ReviewRhythmService;
import com.visionmapping.service.TaskWeekPlanService;
import com.visionmapping.service.support.ArchiveFilter;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V73 phase 2 (FR-73-12, FR-73-13, FR-73-09): the weekly rhythm. The week
 * plan, reviews that are due and each dream's review rhythm, follow-ups and
 * snoozes, and the coach's comments on the person's own plan.
 */
@Component
@RequiredArgsConstructor
public class McpCatalogDayKinds implements McpCatalogContributor {

    private final TaskWeekPlanService weekPlan;
    private final ReviewRhythmService rhythms;
    private final FollowUpService followUps;
    private final FollowUpUndoService followUpUndo;
    private final FollowUpsDueService followUpsDue;
    private final CoachCommentService coachComments;
    private final DreamService dreams;
    private final McpSupport support;

    @Override
    public int order() {
        return 10;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(weekPlanKind(), dueReviewKind(), rhythmKind(), followUpKind(), followUpDueKind(), coachCommentKind());
    }

    private McpCatalogKind weekPlanKind() {
        return McpCatalogKind.builder()
                .name("week_plan").store("WEEKPLAN").label("week plan")
                .description("The tasks planned for a week (the week starts on Monday). id is any date in the week.")
                .key(McpCatalogKind.Key.DATE)
                .list(query -> one(weekPlan.weekPlan(null)))
                .get(day -> weekPlan.weekPlan(LocalDate.ofEpochDay(day)))
                .actions(actions(onKind("plan_tasks", "Plans tasks for a week, or takes them off any week with week empty.",
                        Map.of("tasks", McpArgs.arrayProp("Task codes, such as T-012.", McpArgs.MAX_LIST, Map.of("type", "string")),
                                "week", prop("string", "Any date in the week, YYYY-MM-DD; empty takes them off.")),
                        List.of("tasks"), NOT_UNDONE, (id, in) -> planTasks(in))))
                .build();
    }

    private Object planTasks(JsonNode inputs) {
        List<Long> ids = new ArrayList<>();
        inputs.path("tasks").forEach(code -> ids.add(support.resolveTask(code.asString("")).id()));
        if (ids.isEmpty()) {
            throw new McpToolException("Give at least one task code in tasks.");
        }
        LocalDate week = optionalDate(inputs, "week");
        weekPlan.plan(support.valid(new PlannedWeekRequest(ids, week == null ? "" : week.toString())));
        return weekPlan.weekPlan(week);
    }

    private McpCatalogKind dueReviewKind() {
        return McpCatalogKind.builder()
                .name("due_review").store("DUEREVIEW").label("review that is due")
                .description("Reviews that are due now for each dream, by the dream's review rhythm. Read only: write the review "
                        + "with add_review.")
                .list(query -> rhythms.due())
                .build();
    }

    private McpCatalogKind rhythmKind() {
        return McpCatalogKind.builder()
                .name("review_rhythm").store("RHYTHM").label("review rhythm")
                .description("How often a dream is reviewed: daily, a weekly day, a monthly day, quarterly. One per dream.")
                .parent(McpKind.DREAM).key(McpCatalogKind.Key.PARENT)
                .requestType(ReviewRhythmRequest.class).hidden(java.util.Set.of("dreamId"))
                .list(query -> query.parentId() != null ? one(rhythms.get(query.parentId()).orElse(null))
                        : dreams.listDreams(ArchiveFilter.ACTIVE_ONLY).stream().map(DreamResponse::id)
                                .flatMap(id -> rhythms.get(id).stream()).map(Object.class::cast).toList())
                .get(dreamId -> rhythms.get(dreamId).orElse(null))
                .update((dreamId, request) -> rhythms.save(dreamId, (ReviewRhythmRequest) request))
                .build();
    }

    private McpCatalogKind followUpKind() {
        return McpCatalogKind.builder()
                .name("follow_up").store("FOLLOWUP").label("follow-up").bulk(true)
                .description("A follow-up task or step made from an obstacle, a helper, a partner or a message (V42).")
                .requestType(FollowUpRequest.class)
                .list(query -> followUps.all())
                .add((parent, request) -> followUps.create((FollowUpRequest) request))
                .remove(followUpUndo::undo)
                .actions(actions(onRecord("answer", "Answers a follow-up: RESOLVED, NOT_YET or ADD_NEXT.",
                        Map.of("answer", enumProp("The answer.", List.of("RESOLVED", "NOT_YET", "ADD_NEXT"))),
                        List.of("answer"), NOT_UNDONE, (id, in) -> {
                            followUps.answer(id, optionalEnum(in, "answer", FollowUpEventType.class));
                            return Map.of("answered", in.path("answer").asString(""));
                        })))
                .build();
    }

    private McpCatalogKind followUpDueKind() {
        Map<String, Object> target = Map.of(
                "type", enumProp("What is followed up.", names(SnoozeRecordType.values())),
                "record_id", prop("integer", "The record_id from list_records."));
        Map<String, Object> snooze = new java.util.LinkedHashMap<>(target);
        snooze.put("until", prop("string", "Snooze until this date, YYYY-MM-DD."));
        return McpCatalogKind.builder()
                .name("follow_up_due").store("FOLLOWDUE").label("follow-up that is due")
                .description("People and messages waiting for a follow-up now. Snooze one until a date, or wake it.")
                .list(query -> followUpsDue.due())
                .actions(actions(
                        onKind("snooze", "Hides a follow-up until a date.", snooze, List.of("type", "record_id", "until"),
                                "Undo with the wake action.", (id, in) -> {
                                    followUpsDue.snooze(support.valid(new SnoozeRequest(optionalEnum(in, "type", SnoozeRecordType.class),
                                            requiredLong(in, "record_id"), optionalDate(in, "until"))));
                                    return Map.of("snoozed_until", in.path("until").asString(""));
                                }),
                        onKind("wake", "Shows a snoozed follow-up again at once.", target, List.of("type", "record_id"),
                                "Undo with the snooze action.", (id, in) -> {
                                    followUpsDue.wake(optionalEnum(in, "type", SnoozeRecordType.class), requiredLong(in, "record_id"));
                                    return Map.of("woken", true);
                                })))
                .build();
    }

    private McpCatalogKind coachCommentKind() {
        return McpCatalogKind.builder()
                .name("coach_comment").store("COACHNOTE").label("coach comment")
                .description("What the user's coach wrote on their plan. Read them; mark one read.")
                .list(query -> coachComments.mine())
                .actions(actions(onRecord("mark_read", "Marks a coach comment read.", Map.of(), List.of(),
                        "It stays read.", (id, in) -> coachComments.markRead(id))))
                .build();
    }
}
