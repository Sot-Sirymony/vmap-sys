package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.NOT_UNDONE;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.across;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onKind;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.one;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.text;

import com.visionmapping.dto.request.ChecklistRequest;
import com.visionmapping.dto.request.ContactLogRequest;
import com.visionmapping.dto.request.FollowUpDraftRequest;
import com.visionmapping.dto.request.MarkBlockedRequest;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.RepeatCadence;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.service.BlockMarkingService;
import com.visionmapping.service.ContactLogService;
import com.visionmapping.service.MessageSendService;
import com.visionmapping.service.ObstacleSupportService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.PartnerStageHistoryService;
import com.visionmapping.service.StoryService;
import com.visionmapping.service.TaskChecklistService;
import com.visionmapping.service.TaskHistoryService;
import com.visionmapping.service.TaskRepeatRuleService;
import com.visionmapping.service.support.ArchiveFilter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V73 phase 2 (FR-73-14, FR-73-16, FR-73-07, FR-73-09): everything around a
 * task, and the read-only views and actions of the plan kinds V72.1 already
 * changes (their edits stay with their own tools, D-73-02).
 */
@Component
@RequiredArgsConstructor
@SuppressWarnings("java:S107")
public class McpCatalogTaskKinds implements McpCatalogContributor {

    private final TaskChecklistService checklists;
    private final TaskRepeatRuleService repeatRules;
    private final TaskHistoryService history;
    private final ContactLogService contactLogs;
    private final PartnerService partners;
    private final PartnerStageHistoryService stageHistory;
    private final BlockMarkingService blocking;
    private final ObstacleSupportService obstacleSupport;
    private final StoryService stories;
    private final MessageSendService messageSend;
    private final McpSupport support;
    private final McpDetails details;
    private final McpPlanShapeActions shape;

    @Override
    public int order() {
        return 20;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(checklistKind(), repeatRuleKind(), contactLogKind(), blockedKind(),
                planKind(McpKind.TASK, "task", "PLANTASK", Map.of(
                        "activity", history::activity,
                        "history", history::history), with(blockAction("TASK"), shape.task())),
                planKind(McpKind.STEP, "step", "PLANSTEP", Map.of(), with(blockAction("STEP"), shape.step())),
                // V74 (FR-74-16): vision areas read here; their edits through add_vision_area and update_vision_area.
                planKind(McpKind.AREA, "vision_area", "PLANAREA", Map.of(), List.of()),
                planKind(McpKind.OBSTACLE, "obstacle", "PLANOBST", Map.of("story", id -> stories.story("obstacle", id)), shape.obstacle()),
                // V147 (FR-147-04): helpers and reviews, read in full as the other plan kinds.
                planKind(McpKind.HELPER, "helper", "PLANHELP", Map.of(), shape.helper()),
                planKind(McpKind.REVIEW, "review", "PLANREVIEW", Map.of(), List.of()),
                planKind(McpKind.PARTNER, "partner", "PLANPART", Map.of("stage_history", stageHistory::history), List.of()),
                planKind(McpKind.MESSAGE, "message", "PLANMSG", Map.of("story", id -> stories.story("message", id),
                                // V74 (FR-74-20): the message ready for the user's email app.
                                "email_ready", id -> support.emailReady((com.visionmapping.dto.response.CommunicationMessageResponse)
                                        support.records().get(McpKind.MESSAGE, id))),
                        with(onRecord("follow_up_draft", "Drafts a follow-up message to the same partner (V48).",
                                Map.of("subject", prop("string", "Optional subject."), "message_body", prop("string", "Optional body.")),
                                List.of(), "Archive the new draft to take it back.",
                                (id, in) -> messageSend.followUpDraft(id, support.valid(new FollowUpDraftRequest(
                                        optionalText(in, "subject"), optionalText(in, "message_body"))))), List.of(shape.unsend()))));
    }

    private McpCatalogKind checklistKind() {
        return McpCatalogKind.builder()
                .name("checklist").store("CHECKLIST").label("task checklist")
                .description("A task's checklist. Set items (each a title and done true or false) to replace the whole list; "
                        + "to tick one item, send every item with that one done.")
                .parent(McpKind.TASK).key(McpCatalogKind.Key.PARENT)
                .requestType(ChecklistRequest.class).hidden(java.util.Set.of("taskId", "done", "total"))
                .list(query -> query.parentId() == null ? List.copyOf(checklists.counts()) : one(checklists.get(query.parentId())))
                .get(checklists::get)
                .update((taskId, request) -> checklists.replace(taskId, (ChecklistRequest) request))
                .build();
    }

    private McpCatalogKind repeatRuleKind() {
        return McpCatalogKind.builder()
                .name("repeat_rule").store("REPEAT").label("repeat rule")
                .description("Makes a task come back on a schedule. Start one on a task, change its cadence, pause or stop it.")
                .list(query -> repeatRules.listRules())
                .actions(actions(
                        onKind("start", "Makes a task repeat.", Map.of(
                                        "task", prop("string", "The task's code, such as T-030."),
                                        "cadence", enumProp("How often.", names(RepeatCadence.values())),
                                        "first_due", prop("string", "Optional first due date, YYYY-MM-DD.")),
                                List.of("task", "cadence"), "Undo with the stop action.",
                                (id, in) -> TaskRepeatRuleService.toResponse(repeatRules.repeatTask(
                                        support.resolveTask(text(in, "task")).id(), cadence(in), optionalDate(in, "first_due")))),
                        onRecord("change", "Changes a rule's cadence, or pauses it with active false.", Map.of(
                                        "cadence", enumProp("How often.", names(RepeatCadence.values())),
                                        "active", prop("boolean", "false pauses it, true starts it again.")),
                                List.of(), "Change it back with the change action.",
                                (id, in) -> repeatRules.updateRule(id, optionalEnum(in, "cadence", RepeatCadence.class),
                                        optionalBoolean(in, "active"))),
                        onRecord("stop", "Stops a rule for good; the tasks it made stay.", Map.of(), List.of(),
                                "Start a new rule to repeat it again.", (id, in) -> {
                                    repeatRules.stopRule(id);
                                    return Map.of("stopped", id);
                                })))
                .build();
    }

    private static RepeatCadence cadence(JsonNode inputs) {
        RepeatCadence cadence = optionalEnum(inputs, "cadence", RepeatCadence.class);
        if (cadence == null) {
            throw new McpToolException("Give cadence in inputs.");
        }
        return cadence;
    }

    private McpCatalogKind contactLogKind() {
        return McpCatalogKind.builder()
                .name("contact_log").store("CONTACT").label("contact log entry")
                .description("A call, message, meeting or email with a partner, and what came of it (V44).")
                .parent(McpKind.PARTNER).parentField("partnerId")
                .requestType(ContactLogRequest.class)
                .list(query -> query.parentId() != null ? contactLogs.forPartner(query.parentId())
                        : across(partners.listPartners(org.springframework.data.domain.PageRequest.of(0, McpRecords.MAX_LOOKUP), ArchiveFilter.ACTIVE_ONLY, null).getContent().stream().map(PartnerResponse::id).toList(),
                                contactLogs::forPartner))
                .add((partnerId, request) -> contactLogs.create((ContactLogRequest) request))
                .remove(contactLogs::archive)
                .actions(actions(
                        onRecord("remove", "Takes an entry off the partner's contact log, as the app does.", Map.of(),
                                List.of(), "Undo with the restore action and the same id.", (id, in) -> {
                                    contactLogs.archive(id);
                                    return Map.of("removed", id);
                                }),
                        // V147 (FR-147-27).
                        onRecord("restore", "Brings back an entry that was removed.", Map.of(), List.of(), "Undo with remove.",
                                (id, in) -> {
                                    contactLogs.restore(id);
                                    return Map.of("restored", id);
                                })))
                .build();
    }

    private McpCatalogKind blockedKind() {
        return McpCatalogKind.builder()
                .name("blocked_without_obstacle").store("BLOCKEDNO").label("blocked task with no obstacle")
                .description("Blocked tasks that have no obstacle yet. Add one with add_obstacle.")
                .list(query -> obstacleSupport.blockedWithoutObstacle())
                .build();
    }

    private McpCatalogKind.Action blockAction(String itemType) {
        return onRecord("mark_blocked", "Marks it Blocked and records an obstacle for what is missing (V28).", Map.of(
                        "obstacle_type", enumProp("What is missing.", names(ObstacleType.values())),
                        "reason", prop("string", "Why it is blocked."),
                        "severity", enumProp("How bad.", names(Severity.values()))),
                List.of("obstacle_type", "reason"), "Change its status back with update_task or update_step, and resolve the obstacle.",
                (id, in) -> blocking.markBlocked(support.valid(new MarkBlockedRequest(itemType, id,
                        optionalEnum(in, "obstacle_type", ObstacleType.class), optionalText(in, "reason"),
                        java.util.Objects.requireNonNullElse(optionalEnum(in, "severity", Severity.class), Severity.MEDIUM)))));
    }

    private static List<McpCatalogKind.Action> with(McpCatalogKind.Action first, List<McpCatalogKind.Action> others) {
        List<McpCatalogKind.Action> all = new java.util.ArrayList<>();
        all.add(first);
        all.addAll(others);
        return all;
    }

    /** A plan kind: read and its views and actions here; its edits through its own tools (D-73-02). */
    private McpCatalogKind planKind(McpKind plan, String name, String store, Map<String, Function<Long, Object>> views,
                                    List<McpCatalogKind.Action> offered) {
        Map<String, McpCatalogKind.Action> actions = new LinkedHashMap<>();
        offered.forEach(action -> actions.put(action.name(), action));
        return McpCatalogKind.builder()
                .name(name).store(store).label(plan.label())
                .description("Every detail of a " + plan.label() + " in the plan, its views and actions. Change it with its own tools.")
                .list(query -> support.records().list(plan).stream().map(record -> support.summary(plan, record)).toList())
                .get(id -> details.of(plan, support.records().get(plan, id)))
                .views(views)
                .actions(actions)
                .build();
    }
}
