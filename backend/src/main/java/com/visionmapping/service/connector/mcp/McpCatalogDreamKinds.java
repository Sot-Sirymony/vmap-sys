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
import com.visionmapping.dto.request.GoalSynergyLinkRequest;
import com.visionmapping.dto.request.HabitRequest;
import com.visionmapping.dto.request.IdealPartnerProfileRequest;
import com.visionmapping.dto.request.InnerBlockerCheckinsRequest;
import com.visionmapping.dto.request.InnerBlockerRequest;
import com.visionmapping.dto.request.InnerBlockerStatusRequest;
import com.visionmapping.dto.request.MilestoneRequest;
import com.visionmapping.dto.request.PlanNothingNeededRequest;
import com.visionmapping.dto.request.SelfAssessmentItemRequest;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.entity.enums.GapCoverMethod;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.entity.enums.InnerBlockerAnswer;
import com.visionmapping.entity.enums.InnerBlockerStatus;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.GoalSynergyLinkService;
import com.visionmapping.service.HabitService;
import com.visionmapping.service.IdealPartnerProfileService;
import com.visionmapping.service.InnerBlockerCheckinService;
import com.visionmapping.service.InnerBlockerService;
import com.visionmapping.service.MilestoneService;
import com.visionmapping.service.PlanStatusService;
import com.visionmapping.service.SelfAssessmentService;
import com.visionmapping.service.StrengthsProfileService;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.service.support.ArchiveFilter;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V73 phase 2 (FR-73-15, FR-73-16): everything around a dream. Milestones,
 * habits and their daily checks, goal synergy links, plan status, inner
 * blockers and their check-ins, the strengths profile, ideal partner profiles
 * and the self-assessment.
 */
@Component
@RequiredArgsConstructor
@SuppressWarnings("java:S107")
public class McpCatalogDreamKinds implements McpCatalogContributor {

    private final MilestoneService milestones;
    private final HabitService habits;
    private final GoalSynergyLinkService synergyLinks;
    private final PlanStatusService planStatus;
    private final InnerBlockerService innerBlockers;
    private final InnerBlockerCheckinService checkins;
    private final StrengthsProfileService strengths;
    private final IdealPartnerProfileService idealPartners;
    private final SelfAssessmentService selfAssessment;
    private final DreamService dreams;
    private final GoalService goals;
    private final McpSupport support;

    @Override
    public int order() {
        return 30;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(milestoneKind(), habitKind(), synergyKind(), planStatusKind(), innerBlockerKind(), checkinKind(),
                strengthsKind(), idealPartnerKind(), selfAssessmentKind());
    }

    private List<Long> dreamIds() {
        return dreams.listDreams(ArchiveFilter.ACTIVE_ONLY).stream().map(DreamResponse::id).toList();
    }

    private McpCatalogKind milestoneKind() {
        return McpCatalogKind.builder()
                .name("milestone").store("MILESTONE").label("milestone").bulk(true)
                .description("A milestone reached on the way to a dream, with the day it was reached.")
                .parent(McpKind.DREAM).parentField("dreamId")
                .requestType(MilestoneRequest.class)
                .list(query -> query.parentId() != null ? milestones.listForDream(query.parentId())
                        : across(dreamIds(), milestones::listForDream))
                .add((dreamId, request) -> milestones.create((MilestoneRequest) request))
                .archive(milestones::archive).restore(milestones::restore)
                .build();
    }

    private McpCatalogKind habitKind() {
        Map<String, Object> day = Map.of("date", prop("string", "Optional day, YYYY-MM-DD; today when left out."));
        return McpCatalogKind.builder()
                .name("habit").store("HABIT").label("habit").bulk(true)
                .description("A daily habit with its streak. Check or uncheck a day.")
                .requestType(HabitRequest.class)
                .list(query -> habits.listHabits(support.today(), ArchiveFilter.of(query.includeArchived())))
                .add((parent, request) -> habits.createHabit((HabitRequest) request, support.today()))
                .update((id, request) -> habits.renameHabit(id, (HabitRequest) request, support.today()))
                .archive(habits::archiveHabit).restore(habits::restoreHabit)
                .actions(actions(
                        onRecord("check", "Marks the habit done on a day.", day, List.of(), "Undo with the uncheck action.",
                                (id, in) -> habits.setChecked(id, day(in), true)),
                        onRecord("uncheck", "Marks the habit not done on a day.", day, List.of(), "Undo with the check action.",
                                (id, in) -> habits.setChecked(id, day(in), false))))
                .build();
    }

    private LocalDate day(JsonNode inputs) {
        return Objects.requireNonNullElseGet(optionalDate(inputs, "date"), support::today);
    }

    private McpCatalogKind synergyKind() {
        return McpCatalogKind.builder()
                .name("synergy_link").store("SYNERGY").label("goal synergy link").bulk(true)
                .description("A link between two goals that help each other (V68). Set related_goal_id to the other goal's id.")
                .parent(McpKind.GOAL)
                .requestType(GoalSynergyLinkRequest.class)
                .list(query -> query.parentId() != null ? synergyLinks.listLinks(query.parentId())
                        : across(goals.listGoals(ArchiveFilter.ACTIVE_ONLY).stream().map(GoalResponse::id).toList(),
                                synergyLinks::listLinks))
                .add((goalId, request) -> synergyLinks.createLink(requireParent(goalId), (GoalSynergyLinkRequest) request))
                .remove(synergyLinks::deleteLink)
                .actions(actions(onRecord("unlink", "Removes the link, as the app does.", Map.of(), List.of(),
                        "Add the link again to undo.", (id, in) -> {
                            synergyLinks.deleteLink(id);
                            return Map.of("unlinked", id);
                        })))
                .build();
    }

    private static Long requireParent(Long parentId) {
        if (parentId == null) {
            throw new McpToolException("Give parent: the goal's code.");
        }
        return parentId;
    }

    private McpCatalogKind planStatusKind() {
        Map<String, Object> row = Map.of("row", prop("string", "The checklist row: RESOURCES or PEOPLE."),
                "note", prop("string", "Optional: why nothing is needed."));
        return McpCatalogKind.builder()
                .name("plan_status").store("PLANSTATUS").label("plan checklist")
                .description("A dream's plan checklist (V35, V54): what is done and what is missing. Mark a row as nothing needed.")
                .parent(McpKind.DREAM).key(McpCatalogKind.Key.PARENT)
                .list(query -> query.parentId() != null ? one(planStatus.statusFor(query.parentId()))
                        : List.copyOf(planStatus.summaries()))
                .get(planStatus::statusFor)
                .actions(actions(
                        onRecord("nothing_needed", "Marks a checklist row as nothing needed.", row, List.of("row"),
                                "Undo with clear_nothing_needed.", (dreamId, in) -> planStatus.chooseNothingNeeded(dreamId,
                                        support.valid(new PlanNothingNeededRequest(text(in, "row"), optionalText(in, "note"))))),
                        onRecord("clear_nothing_needed", "Takes back nothing needed on a row.",
                                Map.of("row", prop("string", "The checklist row: RESOURCES or PEOPLE.")), List.of("row"), "Undo with nothing_needed.",
                                (dreamId, in) -> {
                                    planStatus.clearNothingNeeded(dreamId, text(in, "row"));
                                    return planStatus.statusFor(dreamId);
                                })))
                .build();
    }

    private McpCatalogKind innerBlockerKind() {
        return McpCatalogKind.builder()
                .name("inner_blocker").store("INNERBLOCK").label("inner blocker").bulk(true)
                .description("Something inside the user that holds them back (V34): how it shows up and the practice against it.")
                .requestType(InnerBlockerRequest.class)
                .list(query -> innerBlockers.page(null, query.includeArchived(), null, true, support.today(),
                        PageRequest.of(0, McpArgs.MAX_LIST)).content())
                .get(id -> innerBlockers.get(id, support.today()))
                .add((parent, request) -> innerBlockers.create((InnerBlockerRequest) request))
                .update((id, request) -> innerBlockers.update(id, (InnerBlockerRequest) request))
                .archive(id -> innerBlockers.archive(id, false)).restore(innerBlockers::restore)
                .actions(actions(onRecord("set_status", "Marks it ACTIVE or RESOLVED.", Map.of(
                                "status", enumProp("The status.", names(InnerBlockerStatus.values())),
                                "stop_habit", prop("boolean", "Also stop its practice habit.")),
                        List.of("status"), "Set the status back with set_status.",
                        (id, in) -> innerBlockers.changeStatus(id, support.valid(new InnerBlockerStatusRequest(
                                optionalEnum(in, "status", InnerBlockerStatus.class), Boolean.TRUE.equals(optionalBoolean(in, "stop_habit"))))))))
                .build();
    }

    private McpCatalogKind checkinKind() {
        return McpCatalogKind.builder()
                .name("inner_checkin").store("INNERCHECK").label("inner blocker check-in")
                .description("How each inner blocker went, recorded on a review (YES, PARTLY, NO, NOT_DONE). id is the review's id.")
                .parent(McpKind.REVIEW).key(McpCatalogKind.Key.PARENT)
                .list(query -> query.parentId() == null ? List.of() : one(checkins.list(query.parentId())))
                .get(checkins::list)
                .actions(actions(onRecord("answer", "Records the answer for one inner blocker on this review.", Map.of(
                                "inner_blocker_id", prop("integer", "The inner blocker's id."),
                                "answer", enumProp("How it went.", names(InnerBlockerAnswer.values()))),
                        List.of("inner_blocker_id", "answer"), "Answer again to change it.",
                        (reviewId, in) -> checkins.save(reviewId, support.valid(new InnerBlockerCheckinsRequest(new ArrayList<>(List.of(
                                new InnerBlockerCheckinsRequest.Checkin(McpArgs.requiredLong(in, "inner_blocker_id"),
                                        optionalEnum(in, "answer", InnerBlockerAnswer.class))))))))))
                .build();
    }

    private McpCatalogKind strengthsKind() {
        return McpCatalogKind.builder()
                .name("strengths").store("STRENGTHS").label("strengths profile")
                .description("A dream's strengths and gaps profile (V66). Save a snapshot to keep today's picture.")
                .parent(McpKind.DREAM).key(McpCatalogKind.Key.PARENT)
                .list(query -> query.parentId() == null ? List.of() : one(strengths.profile(query.parentId())))
                .get(strengths::profile)
                .actions(actions(
                        onRecord("snapshot", "Saves a snapshot of the profile.", Map.of(), List.of(), NOT_UNDONE,
                                (dreamId, in) -> strengths.saveSnapshot(dreamId)),
                        // V150 (FR-150-15).
                        onRecord("set_about_work", "Says whether the dream is about work or study.",
                                Map.of("about_work", prop("boolean", "true for work or study.")), List.of("about_work"),
                                "Set it again to change it.", (dreamId, in) -> {
                                    Boolean aboutWork = optionalBoolean(in, "about_work");
                                    if (aboutWork == null) {
                                        throw new McpToolException("about_work must be true or false.");
                                    }
                                    strengths.setAboutWork(dreamId, aboutWork);
                                    return Map.of("about_work", aboutWork);
                                })))
                .build();
    }

    private McpCatalogKind idealPartnerKind() {
        return McpCatalogKind.builder()
                .name("ideal_partner").store("IDEALPART").label("ideal partner profile")
                .description("The partner a step needs: experience, character, motivation and what the user offers in return.")
                .parent(McpKind.STEP).parentField("stepId")
                .requestType(IdealPartnerProfileRequest.class)
                .list(query -> idealPartners.listProfiles(ArchiveFilter.of(query.includeArchived())).stream()
                        .filter(profile -> query.parentId() == null || query.parentId().equals(profile.stepId())).toList())
                .get(idealPartners::getProfile)
                .add((stepId, request) -> idealPartners.createProfile((IdealPartnerProfileRequest) request))
                .update((id, request) -> idealPartners.updateProfile(id, (IdealPartnerProfileRequest) request))
                .archive(idealPartners::archiveProfile).restore(idealPartners::restoreProfile)
                .build();
    }

    private McpCatalogKind selfAssessmentKind() {
        return McpCatalogKind.builder()
                .name("self_assessment").store("SELFASSESS").label("self-assessment item")
                .description("A strength or weakness for a dream, with evidence and an outside view (V65).")
                .parent(McpKind.DREAM).parentField("dreamId")
                .requestType(SelfAssessmentItemRequest.class)
                .list(query -> selfAssessment.listItems(query.parentId(), ArchiveFilter.of(query.includeArchived())))
                .add((dreamId, request) -> selfAssessment.createItem((SelfAssessmentItemRequest) request))
                .update((id, request) -> selfAssessment.updateItem(id, (SelfAssessmentItemRequest) request))
                .archive(id -> selfAssessment.archiveItem(id, false)).restore(selfAssessment::restoreItem)
                // V150 (FR-150-14): the gap's way to an action, as on Strengths and gaps.
                .views(Map.of("helper_matches", selfAssessment::helperMatches))
                .actions(actions(
                        onRecord("set_top_gap", "Puts a gap in its dream's top 3, or takes it out. The user chooses.",
                                Map.of("top_gap", prop("boolean", "true in, false out.")), List.of("top_gap"),
                                "Set it back with set_top_gap.", (id, in) -> {
                                    Boolean top = optionalBoolean(in, "top_gap");
                                    if (top == null) {
                                        throw new McpToolException("top_gap must be true or false.");
                                    }
                                    return selfAssessment.setTopGap(id, top);
                                }),
                        onRecord("set_next_action", "Links a gap's next step or task, or adds a step from goal, title and date.", Map.of(
                                        "step", prop("string", "A step's code of the dream."),
                                        "task", prop("string", "A task's code of the dream."),
                                        "goal", prop("string", "For a new step: the goal's code."),
                                        "title", prop("string", "For a new step: its title."),
                                        "target_date", prop("string", "For a new step: YYYY-MM-DD.")),
                                List.of(), "Change it with set_next_action; archive a new step to take it back.", this::nextAction),
                        onRecord("set_cover", "Says how an important gap is covered: a partner, delegate, resource, learn or accept.",
                                coverInputs(), List.of("method"), "Take it back with remove_cover.", this::cover),
                        onRecord("remove_cover", "Removes a gap's cover.", Map.of("remove_linked", prop("boolean",
                                        "true also archives the partner or step the cover made.")), List.of(), "Set it again with set_cover.",
                                (id, in) -> {
                                    boolean linked = Boolean.TRUE.equals(optionalBoolean(in, "remove_linked"));
                                    if (linked && !McpCatalog.scopeAllowed(ConnectorScopes.PLAN_ARCHIVE)) {
                                        throw McpToolException.notAllowed("Removing what the cover made needs \"Archive and restore items\". "
                                                + "Send remove_linked false, or connect again and tick it.");
                                    }
                                    return selfAssessment.removeCover(id, linked);
                                })))
                .build();
    }

    private static Map<String, Object> coverInputs() {
        Map<String, Object> inputs = new java.util.LinkedHashMap<>();
        inputs.put("method", enumProp("How it is covered.", names(GapCoverMethod.values())));
        inputs.put("note", prop("string", "DELEGATE: who; RESOURCE: the source; ACCEPT: why it is fine."));
        inputs.put("partner_name", prop("string", "PARTNER: a new partner's name."));
        inputs.put("partner_support_type", enumProp("PARTNER: their support.", names(PartnerSupportType.values())));
        inputs.put("partner", prop("string", "A partner you already have, such as P-002."));
        inputs.put("helper", prop("string", "A helper you already have, such as H-003."));
        inputs.put("goal", prop("string", "LEARN: the goal's code."));
        inputs.put("target_date", prop("string", "LEARN: YYYY-MM-DD."));
        return inputs;
    }

    private Object cover(Long id, JsonNode in) {
        String goal = optionalText(in, "goal");
        return selfAssessment.setCover(id, support.valid(new GapCoverRequest(optionalEnum(in, "method", GapCoverMethod.class),
                optionalText(in, "note"), optionalText(in, "partner_name"),
                optionalEnum(in, "partner_support_type", PartnerSupportType.class),
                goal == null ? null : support.resolveGoal(goal).id(), optionalDate(in, "target_date"),
                recordRef(in, "partner", McpKind.PARTNER), recordRef(in, "helper", McpKind.HELPER))));
    }

    private Object nextAction(Long id, JsonNode in) {
        String step = optionalText(in, "step");
        String task = optionalText(in, "task");
        String goal = optionalText(in, "goal");
        return selfAssessment.setNextAction(id, support.valid(new GapActionRequest(
                step == null ? null : support.resolveStep(step).id(), task == null ? null : support.resolveTask(task).id(),
                goal == null ? null : support.resolveGoal(goal).id(), optionalText(in, "title"), optionalDate(in, "target_date"))));
    }

    private Long recordRef(JsonNode in, String name, McpKind kind) {
        String ref = optionalText(in, name);
        return ref == null ? null : support.records().id(support.records().find(kind, ref));
    }
}
