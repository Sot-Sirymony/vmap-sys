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
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.one;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.text;

import com.visionmapping.dto.request.GapActionRequest;
import com.visionmapping.dto.request.GapCoverRequest;
import com.visionmapping.dto.request.InnerBlockerRequest;
import com.visionmapping.dto.request.MilestoneRequest;
import com.visionmapping.dto.request.SelfAssessmentItemRequest;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.GapCoverRemovalResponse;
import com.visionmapping.entity.enums.EarlyWarningKind;
import com.visionmapping.entity.enums.GapCoverMethod;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.MilestoneService;
import com.visionmapping.service.PlanStatusService;
import com.visionmapping.service.SelfAssessmentService;
import com.visionmapping.service.StrengthsProfileService;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.service.support.ArchiveFilter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V148 (BRD V148): the Plan checklist and what finishes it: milestones, the
 * checklist with "Nothing needed for now" and its early warnings, the strengths
 * profile, and the strengths and gaps with the ways to cover them.
 */
@Component
@RequiredArgsConstructor
public class McpCatalogChecklistKinds implements McpCatalogContributor {

    static final String HELPER_MATCHES = "helper_matches";
    private static final String ARCHIVE_LINKED = "archive_linked";

    private final MilestoneService milestones;
    private final McpPlanChecklist checklist;
    private final PlanStatusService planStatus;
    private final StrengthsProfileService strengths;
    private final SelfAssessmentService selfAssessment;
    private final DreamService dreams;
    private final McpSupport support;

    @Override
    public int order() {
        return 25;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(planStatusKind(), milestoneKind(), strengthsKind(), selfAssessmentKind());
    }

    private McpCatalogKind planStatusKind() {
        Map<String, Object> row = Map.of("row", enumProp("The checklist row.", List.of(McpPlanChecklist.RESOURCES, McpPlanChecklist.PEOPLE)));
        Map<String, Object> rowAndNote = new LinkedHashMap<>(row);
        rowAndNote.put("note", prop("string", "Optional: why nothing is needed."));
        Map<String, Object> warning = Map.of("warning", enumProp("The warning, from the view warnings.",
                McpPlanChecklist.SHOWN_KINDS.stream().map(Enum::name).sorted().toList()));
        return McpCatalogKind.builder()
                .name("plan_status").store("PLANSTATUS").label("plan checklist")
                .description("A dream's plan checklist (V35, V54): what is done and what is missing. next is the row to do now and how "
                        + "names the tool that finishes a row; a row is never ticked by hand. Mark resources or people as nothing needed with "
                        + "update_record (undo_change takes it back). The list shows every dream, those that need work first.")
                .parent(McpKind.DREAM).key(McpCatalogKind.Key.PARENT)
                .requestType(McpPlanChecklist.NothingNeededFields.class)
                .list(query -> query.parentId() != null ? one(checklist.read(query.parentId())) : List.copyOf(planStatus.standings()))
                .get(checklist::read)
                .update((dreamId, request) -> checklist.update(dreamId, (McpPlanChecklist.NothingNeededFields) request))
                .views(Map.of("warnings", checklist::warnings))
                .actions(actions(
                        onRecord("nothing_needed", "Marks a checklist row as nothing needed. Prefer update_record, which can be undone.",
                                rowAndNote, List.of("row"), "Undo with clear_nothing_needed.",
                                (dreamId, in) -> checklist.mark(dreamId, text(in, "row"), optionalText(in, "note"))),
                        onRecord("clear_nothing_needed", "Takes back nothing needed on a row.", row, List.of("row"),
                                "Undo with nothing_needed.", (dreamId, in) -> checklist.clear(dreamId, text(in, "row"))),
                        onRecord("hide_warning", "Hides an early warning until its figures change.", warning, List.of("warning"),
                                "Undo with show_warning.", (dreamId, in) -> checklist.hideWarning(dreamId, warning(in), true)),
                        onRecord("show_warning", "Shows a hidden early warning again.", warning, List.of("warning"),
                                "Undo with hide_warning.", (dreamId, in) -> checklist.hideWarning(dreamId, warning(in), false))))
                .build();
    }

    private static EarlyWarningKind warning(JsonNode inputs) {
        return Objects.requireNonNull(optionalEnum(inputs, "warning", EarlyWarningKind.class));
    }

    private McpCatalogKind milestoneKind() {
        return McpCatalogKind.builder()
                .name("milestone").store("MILESTONE").label("milestone").bulk(true)
                .description("A milestone reached on the way to a dream, with the day it was reached.")
                .parent(McpKind.DREAM).parentField("dreamId")
                .requestType(MilestoneRequest.class)
                .list(query -> query.parentId() != null ? milestones.listKept(query.parentId(), query.includeArchived())
                        : across(dreams.listDreams(ArchiveFilter.ACTIVE_ONLY).stream().map(DreamResponse::id).toList(),
                                dreamId -> milestones.listKept(dreamId, query.includeArchived())))
                .get(milestones::getKept)
                .add((dreamId, request) -> milestones.create((MilestoneRequest) request))
                .update((id, request) -> milestones.update(id, (MilestoneRequest) request))
                .archive(milestones::archive).restore(milestones::restore)
                .build();
    }

    private McpCatalogKind strengthsKind() {
        return McpCatalogKind.builder()
                .name("strengths").store("STRENGTHS").label("strengths profile")
                .description("A dream's strengths and gaps profile (V66). Save a snapshot to keep today's picture. Its items are kind "
                        + "self_assessment.")
                .parent(McpKind.DREAM).key(McpCatalogKind.Key.PARENT)
                .list(query -> query.parentId() == null ? List.of() : one(strengths.profile(query.parentId())))
                .get(strengths::profile)
                .actions(actions(
                        onRecord("snapshot", "Saves a snapshot of the profile.", Map.of(), List.of(), NOT_UNDONE,
                                (dreamId, in) -> strengths.saveSnapshot(dreamId)),
                        onRecord("set_about_work", "Says whether the dream is about work or study.",
                                Map.of("about_work", prop("boolean", "true when it is about work or study.")), List.of("about_work"),
                                "Set it again to change it.", (dreamId, in) -> {
                                    strengths.setAboutWork(dreamId, yes(in, "about_work"));
                                    return strengths.profile(dreamId);
                                })))
                .build();
    }

    private McpCatalogKind selfAssessmentKind() {
        return McpCatalogKind.builder()
                .name("self_assessment").store("SELFASSESS").label("self-assessment item")
                .description("A strength or weakness for a dream, with evidence and an outside view (V65). A weakness that matters a lot "
                        + "(relevance HIGH) needs one way to cover it: the action cover. View helper_matches shows who fits.")
                .parent(McpKind.DREAM).parentField("dreamId")
                .requestType(SelfAssessmentItemRequest.class)
                .list(query -> selfAssessment.listItems(query.parentId(), ArchiveFilter.of(query.includeArchived())))
                .add((dreamId, request) -> selfAssessment.createItem((SelfAssessmentItemRequest) request))
                .update((id, request) -> selfAssessment.updateItem(id, (SelfAssessmentItemRequest) request))
                .archive(id -> selfAssessment.archiveItem(id, false)).restore(selfAssessment::restoreItem)
                .views(Map.of(HELPER_MATCHES, selfAssessment::helperMatches))
                .actions(actions(coverAction(), removeCoverAction(), topGapAction(), nextActionAction(), moveAction()))
                .build();
    }

    /** FR-148-15. */
    private McpCatalogKind.Action coverAction() {
        Map<String, Object> inputs = new LinkedHashMap<>();
        inputs.put("method", enumProp("The one way the gap is covered.", names(GapCoverMethod.values())));
        inputs.put("note", prop("string", "DELEGATE: who or what carries it. RESOURCE: who or what supplies it. ACCEPT: why it does not "
                + "matter enough. Optional for the others."));
        inputs.put("partner", prop("string", "PARTNER: the code or id of a partner the user already has."));
        inputs.put("partner_name", prop("string", "PARTNER: the name of a new partner to add."));
        inputs.put("partner_support_type", enumProp("For a new partner.", names(PartnerSupportType.values())));
        inputs.put("helper", prop("string", "PARTNER or RESOURCE: the code or id of a helper the user already has."));
        inputs.put("goal", prop("string", "LEARN: the goal of this dream that gets the learning step."));
        inputs.put("target_date", prop("string", "LEARN: when the learning step is done, " + McpCoreTools.DATE));
        return onRecord("cover", "Sets how a gap is covered. LEARN adds a step to the plan, partner_name adds a partner, DELEGATE and "
                        + "RESOURCE add a row to a learning module: tell the user.",
                inputs, List.of("method"), "Undo with remove_cover; archive_linked also takes away what it added.",
                (id, in) -> selfAssessment.setCover(id, support.valid(new GapCoverRequest(optionalEnum(in, "method", GapCoverMethod.class),
                        optionalText(in, "note"), optionalText(in, "partner_name"),
                        optionalEnum(in, "partner_support_type", PartnerSupportType.class), ref(McpKind.GOAL, in, "goal"),
                        optionalDate(in, "target_date"), ref(McpKind.PARTNER, in, "partner"), ref(McpKind.HELPER, in, "helper")))));
    }

    /** FR-148-16. */
    private McpCatalogKind.Action removeCoverAction() {
        return onRecord("remove_cover", "Takes away the way a gap is covered, so another can be chosen.",
                Map.of(ARCHIVE_LINKED, prop("boolean", "true also archives the partner or step that cover added, or removes its module row. "
                        + "Needs the archive permission.")), List.of(), "Cover it again with cover.",
                (id, in) -> {
                    boolean linked = yes(in, ARCHIVE_LINKED);
                    if (linked) {
                        McpCatalog.requireScope(ConnectorScopes.PLAN_ARCHIVE);
                    }
                    GapCoverRemovalResponse removed = selfAssessment.removeCover(id, linked);
                    Map<String, Object> answer = new LinkedHashMap<>();
                    answer.put("linked_record_taken_away", removed.linkedItemRemoved());
                    if (removed.note() != null) {
                        answer.put("note", removed.note());
                    }
                    return answer;
                });
    }

    /** FR-148-17. */
    private McpCatalogKind.Action topGapAction() {
        return onRecord("set_top_gap", "Puts a gap in the dream's top 3, or takes it out.",
                Map.of("top_gap", prop("boolean", "true puts it in, false takes it out.")), List.of("top_gap"), "Set it again to change it.",
                (id, in) -> selfAssessment.setTopGap(id, yes(in, "top_gap")));
    }

    private McpCatalogKind.Action nextActionAction() {
        return onRecord("set_next_action", "Sets a gap's next action: a step or task of this dream, or a new step (goal, title, target_date).",
                Map.of("step", prop("string", "A step's code or id."), "task", prop("string", "A task's code or id."),
                        "goal", prop("string", "For a new step: its goal."), "title", prop("string", "For a new step: its title."),
                        "target_date", prop("string", "For a new step, " + McpCoreTools.DATE)), List.of(),
                "Set another one; archive_item takes away a new step.",
                (id, in) -> selfAssessment.setNextAction(id, support.valid(new GapActionRequest(ref(McpKind.STEP, in, "step"),
                        ref(McpKind.TASK, in, "task"), ref(McpKind.GOAL, in, "goal"), optionalText(in, "title"),
                        optionalDate(in, "target_date")))));
    }

    /** FR-148-18. */
    private McpCatalogKind.Action moveAction() {
        return onRecord("move_to_inner_blocker", "Turns a weakness from the 2-minute check into an inner blocker and archives the weakness. "
                        + "Needs the archive permission.",
                Map.of("blocker", prop("string", "The inner blocker in a few words."), "shows_up", prop("string", "Optional: how it shows up."),
                        "practice", prop("string", "One short practice against it."),
                        "chain_key", prop("string", "Optional chain, from describe_kinds inner_blocker."),
                        "dream", prop("string", "Optional dream code; left out, it holds for all dreams.")), List.of("blocker", "practice"),
                "Archive the inner blocker and restore this item.",
                (id, in) -> {
                    McpCatalog.requireScope(ConnectorScopes.PLAN_ARCHIVE);
                    return selfAssessment.moveToInnerBlocker(id, support.valid(new InnerBlockerRequest(optionalText(in, "blocker"),
                            optionalText(in, "shows_up"), optionalText(in, "practice"), optionalText(in, "chain_key"),
                            ref(McpKind.DREAM, in, "dream"))));
                });
    }

    private static boolean yes(JsonNode inputs, String name) {
        return Boolean.TRUE.equals(optionalBoolean(inputs, name));
    }

    /** The id behind a code or id, or null when it was left out. */
    @Nullable
    private Long ref(McpKind kind, JsonNode inputs, String name) {
        String ref = optionalText(inputs, name);
        return ref == null ? null : support.records().id(support.records().find(kind, ref));
    }
}
