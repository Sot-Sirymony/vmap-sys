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
import com.visionmapping.dto.request.GapStepRequest;
import com.visionmapping.dto.request.MarkBlockedRequest;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.RepeatCadence;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.service.BlockMarkingService;
import com.visionmapping.service.ContactLogService;
import com.visionmapping.service.GapStepService;
import com.visionmapping.service.MessageSendService;
import com.visionmapping.service.ObstacleSupportService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.PartnerStageHistoryService;
import com.visionmapping.service.StoryService;
import com.visionmapping.service.TaskChecklistService;
import com.visionmapping.service.TaskHistoryService;
import com.visionmapping.service.TaskRepeatRuleService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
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
    private final GapStepService gapSteps;
    private final EntityLookup lookup;

    @Override
    public int order() {
        return 20;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(checklistKind(), repeatRuleKind(), contactLogKind(), blockedKind(),
                planKind(McpKind.TASK, "task", "PLANTASK", Map.of(
                        "activity", history::activity,
                        "history", history::history), blockAction("TASK")),
                planKind(McpKind.STEP, "step", "PLANSTEP", Map.of(), blockAction("STEP"), gapStepAction()),
                // V74 (FR-74-16): vision areas read here; their edits through add_vision_area and update_vision_area.
                planKind(McpKind.AREA, "vision_area", "PLANAREA", Map.of()),
                planKind(McpKind.OBSTACLE, "obstacle", "PLANOBST", Map.of("story", id -> stories.story("obstacle", id)), convertAction()),
                // V147 (FR-147-04): helpers and reviews, read in full as the other plan kinds.
                planKind(McpKind.HELPER, "helper", "PLANHELP", Map.of()),
                planKind(McpKind.REVIEW, "review", "PLANREVIEW", Map.of()),
                planKind(McpKind.PARTNER, "partner", "PLANPART", Map.of("stage_history", stageHistory::history)),
                planKind(McpKind.MESSAGE, "message", "PLANMSG", Map.of("story", id -> stories.story("message", id),
                                // V74 (FR-74-20): the message ready for the user's email app.
                                "email_ready", id -> support.emailReady((com.visionmapping.dto.response.CommunicationMessageResponse)
                                        support.records().get(McpKind.MESSAGE, id))),
                        onRecord("follow_up_draft", "Drafts a follow-up message to the same partner (V48).",
                                Map.of("subject", prop("string", "Optional subject."), "message_body", prop("string", "Optional body.")),
                                List.of(), "Archive the new draft to take it back.",
                                (id, in) -> messageSend.followUpDraft(id, support.valid(new FollowUpDraftRequest(
                                        optionalText(in, "subject"), optionalText(in, "message_body")))))));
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

    /** V150 (FR-150-16): a "find help" step from the gap written on a step. */
    private McpCatalogKind.Action gapStepAction() {
        return onRecord("add_gap_step", "Makes a \"find help\" step before a step from the gap in its resources.", gapStepInputs(false),
                List.of("title", "target_date"), "Archive the new step to take it back.",
                (id, in) -> gapStep(gapSteps.createFromStep(id, gapStepRequest(in))));
    }

    /** V150 (FR-150-16): the same from an obstacle, which then sits on the new step. */
    private McpCatalogKind.Action convertAction() {
        return onRecord("convert_to_step", "Turns an obstacle into a \"find help\" step.", gapStepInputs(true),
                List.of("title", "target_date"), "Archive the new step, and move the obstacle back, to take it back.",
                (id, in) -> gapStep(gapSteps.createFromObstacle(id, gapStepRequest(in))));
    }

    private static Map<String, Object> gapStepInputs(boolean fromObstacle) {
        Map<String, Object> inputs = new LinkedHashMap<>();
        inputs.put("title", prop("string", "The new step's title."));
        inputs.put("target_date", prop("string", "YYYY-MM-DD."));
        inputs.put("description", prop("string", "Optional."));
        inputs.put("owner", prop("string", "Optional; the user when not sent."));
        inputs.put("priority", enumProp("Optional; MEDIUM when not sent.", names(Priority.values())));
        inputs.put("gap_kind", enumProp("Optional: what is missing.", names(ObstacleType.values())));
        inputs.put("create_partner", prop("boolean", "Also add a partner to contact."));
        inputs.put("partner_name", prop("string", "Optional name of that partner."));
        inputs.put("partner_support_type", enumProp("Optional support.", names(PartnerSupportType.values())));
        if (fromObstacle) {
            inputs.put("goal", prop("string", "The goal's code; only when the obstacle is on no step."));
        }
        return inputs;
    }

    private GapStepRequest gapStepRequest(JsonNode in) {
        String goal = optionalText(in, "goal");
        String owner = optionalText(in, "owner");
        ObstacleType gapKind = optionalEnum(in, "gap_kind", ObstacleType.class);
        return support.valid(new GapStepRequest(goal == null ? null : support.resolveGoal(goal).id(), optionalText(in, "title"),
                optionalText(in, "description"), owner == null ? lookup.currentUser().getFullName() : owner,
                java.util.Objects.requireNonNullElse(optionalEnum(in, "priority", Priority.class), Priority.MEDIUM),
                optionalDate(in, "target_date"), gapKind == null ? null : gapKind.name(),
                Boolean.TRUE.equals(optionalBoolean(in, "create_partner")), optionalText(in, "partner_name"),
                optionalEnum(in, "partner_support_type", PartnerSupportType.class)));
    }

    private Map<String, Object> gapStep(com.visionmapping.dto.response.GapStepResponse made) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("step", support.summary(McpKind.STEP, made.step()));
        if (made.partner() != null) {
            answer.put("partner", support.summary(McpKind.PARTNER, made.partner()));
        }
        if (made.obstacle() != null) {
            answer.put("obstacle", support.summary(McpKind.OBSTACLE, made.obstacle()));
        }
        return answer;
    }

    /** A plan kind: read and its views and actions here; its edits through its own tools (D-73-02). */
    private McpCatalogKind planKind(McpKind plan, String name, String store, Map<String, Function<Long, Object>> views,
                                    McpCatalogKind.Action... offered) {
        Map<String, McpCatalogKind.Action> actions = actions(offered);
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
