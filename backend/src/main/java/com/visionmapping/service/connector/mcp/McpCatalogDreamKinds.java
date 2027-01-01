package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.across;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.one;

import com.visionmapping.dto.request.GoalSynergyLinkRequest;
import com.visionmapping.dto.request.HabitRequest;
import com.visionmapping.dto.request.IdealPartnerProfileRequest;
import com.visionmapping.dto.request.InnerBlockerCheckinsRequest;
import com.visionmapping.dto.request.InnerBlockerHabitRequest;
import com.visionmapping.dto.request.InnerBlockerRequest;
import com.visionmapping.dto.request.InnerBlockerStatusRequest;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.entity.enums.InnerBlockerAnswer;
import com.visionmapping.entity.enums.InnerBlockerStatus;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.GoalSynergyLinkService;
import com.visionmapping.service.HabitService;
import com.visionmapping.service.IdealPartnerProfileService;
import com.visionmapping.service.InnerBlockerCheckinService;
import com.visionmapping.service.InnerBlockerService;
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
 * V73 phase 2 (FR-73-15, FR-73-16): everything around a dream. Habits and
 * their daily checks, goal synergy links, inner blockers and their check-ins,
 * and ideal partner profiles. The plan checklist, milestones, strengths and the
 * self-assessment are in {@link McpCatalogChecklistKinds} (V148).
 */
@Component
@RequiredArgsConstructor
public class McpCatalogDreamKinds implements McpCatalogContributor {

    private final HabitService habits;
    private final GoalSynergyLinkService synergyLinks;
    private final InnerBlockerService innerBlockers;
    private final InnerBlockerCheckinService checkins;
    private final IdealPartnerProfileService idealPartners;
    private final GoalService goals;
    private final McpSupport support;

    @Override
    public int order() {
        return 30;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(habitKind(), synergyKind(), innerBlockerKind(), checkinKind(), idealPartnerKind());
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
                                optionalEnum(in, "status", InnerBlockerStatus.class), Boolean.TRUE.equals(optionalBoolean(in, "stop_habit")))))),
                        // V149 (FR-149-21).
                        onRecord("make_habit", "Makes a daily practice habit from it.",
                                Map.of("name", prop("string", "The habit's name.")), List.of("name"), "Archive the habit to take it back.",
                                (id, in) -> innerBlockers.makeHabit(id, support.valid(new InnerBlockerHabitRequest(optionalText(in, "name"))),
                                        support.today()))))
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
}
