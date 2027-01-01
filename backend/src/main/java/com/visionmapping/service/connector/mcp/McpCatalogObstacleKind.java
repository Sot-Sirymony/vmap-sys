package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.text;

import com.visionmapping.dto.request.AnswerRequest;
import com.visionmapping.dto.request.AnswerUndo;
import com.visionmapping.dto.request.AskForHelpRequest;
import com.visionmapping.dto.request.GapStepRequest;
import com.visionmapping.dto.request.HelperActionRequest;
import com.visionmapping.dto.response.AnswerResponse;
import com.visionmapping.dto.response.AskForHelpResponse;
import com.visionmapping.dto.response.GapStepResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.RequestAnswer;
import com.visionmapping.service.GapStepService;
import com.visionmapping.service.HelperActionService;
import com.visionmapping.service.ObstacleAskService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.RequestAnswerService;
import com.visionmapping.service.StoryService;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V148 (FR-148-01 to FR-148-07, FR-148-16 to FR-148-21): the obstacle kind.
 * Its edits stay with add_obstacle, update_obstacle and link_helper; here it is
 * read, and worked on through the services behind the Obstacles page.
 */
@Component
@RequiredArgsConstructor
@SuppressWarnings("java:S107")
public class McpCatalogObstacleKind implements McpCatalogContributor {

    static final String ARCHIVED = "This obstacle is archived. Bring it back with restore_item first.";
    static final String ONE_PERSON = "Give helper or person_name, not both.";
    private static final String TEXT = "string";
    private static final String HELPER = "helper";
    private static final String TITLE = "title";
    private static final String OWNER = "owner";
    private static final String PRIORITY = "priority";
    private static final String OBSTACLE = "obstacle";
    private static final String BEFORE = "before";

    private final McpObstacles view;
    private final McpSupport support;
    private final StoryService stories;
    private final ObstacleService obstacles;
    private final ObstacleAskService asking;
    private final RequestAnswerService answers;
    private final GapStepService gapSteps;
    private final HelperActionService helperActions;

    /** Right after the kinds around a task. */
    @Override
    public int order() {
        return 21;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        Map<String, Function<Long, Object>> views = new LinkedHashMap<>();
        views.put("story", id -> stories.story(OBSTACLE, id));
        views.put("related", view::related);
        return List.of(McpCatalogKind.builder()
                .name(OBSTACLE).store("PLANOBST").label(OBSTACLE)
                .description("What blocks a step or task. list_records takes parent (a dream, goal, step or task code), filter and "
                        + "include_archived. next_step says what to do now: FIND_HELP, ASK, WAITING, FOLLOW_UP, WRITE_ANSWER or CLOSE. "
                        + "to_resolve and to_accept say what closing still needs. Change it with add_obstacle, update_obstacle, "
                        + "link_helper, archive_item and restore_item; the view related shows how similar ones were solved.")
                .planParent(true).filters(McpObstacles.filterNames())
                .list(view::list)
                .get(id -> view.full(view.get(id)))
                .views(views)
                .actions(actions(askForHelp(), writeAnswer(), undoAnswer(), makeStep(), addAction(), releaseExpectation()))
                .build());
    }

    // ---------------------------------------------------------------- ask, answer

    private McpCatalogKind.Action askForHelp() {
        Map<String, Object> inputs = new LinkedHashMap<>();
        inputs.put(HELPER, prop(TEXT, "Who to ask: helper code (H-001) or id, a person or organization."));
        inputs.put("person_name", prop(TEXT, "Or a person's name: found among the partners, else added as partner and helper."));
        inputs.put("subject", prop(TEXT, "Optional subject."));
        inputs.put("message_body", prop(TEXT, "The whole message, as the user agreed it."));
        inputs.put("mark_sent", prop("boolean", "true only after the user says they sent it. Default false: a draft."));
        inputs.put("follow_up_date", prop(TEXT, "With mark_sent: when to follow up, YYYY-MM-DD. Default in 7 days."));
        inputs.put("no_follow_up", prop("boolean", "With mark_sent: true for no follow-up date."));
        return onRecord("ask_for_help", "Saves a message asking one person for help with this obstacle and puts them on it. Vision "
                        + "Mapping sends nothing: the user sends it.", inputs, List.of("message_body"),
                "Archive the message with archive_item, and take the person off with link_helper and unlink.", this::ask);
    }

    private Object ask(Long id, JsonNode in) {
        live(id);
        String helper = optionalText(in, HELPER);
        String person = optionalText(in, "person_name");
        if (helper != null && person != null) {
            throw new McpToolException(ONE_PERSON);
        }
        boolean sent = Boolean.TRUE.equals(optionalBoolean(in, "mark_sent"));
        AskForHelpResponse asked = asking.ask(id, support.valid(new AskForHelpRequest(helper == null ? null : helperId(in), person,
                optionalText(in, "subject"), text(in, "message_body"), optionalDate(in, "follow_up_date"), sent,
                optionalBoolean(in, "no_follow_up"))));
        Map<String, Object> answer = changed(id);
        answer.put("message", support.summary(McpKind.MESSAGE, asked.message()));
        if (!sent) {
            answer.put("email_ready", support.emailReady(asked.message()));
        }
        return answer;
    }

    private McpCatalogKind.Action writeAnswer() {
        Map<String, Object> inputs = new LinkedHashMap<>();
        inputs.put(HELPER, prop(TEXT, "Who answered: helper code or id, on this obstacle."));
        inputs.put("answer", enumProp("What they said.", names(RequestAnswer.values())));
        inputs.put("note", prop(TEXT, "Optional: their words."));
        inputs.put("follow_up_date", prop(TEXT, "For NOT_NOW: when to ask again, YYYY-MM-DD, within a year."));
        return onRecord("write_answer", "Writes down what a person answered, on the message, the helper and the partner together. It "
                        + "does not close the obstacle.", inputs, List.of(HELPER, "answer"),
                "Run undo_answer with the same helper and the before of this answer.", (id, in) -> {
                    live(id);
                    AnswerResponse written = answers.answerHelper(id, helperId(in), support.valid(new AnswerRequest(
                            optionalEnum(in, "answer", RequestAnswer.class), optionalText(in, "note"),
                            optionalDate(in, "follow_up_date"))));
                    Map<String, Object> answer = changed(id);
                    answer.put("changes", support.merge().tree(written.changes()));
                    answer.put(BEFORE, support.merge().tree(written.undo()));
                    return answer;
                });
    }

    private McpCatalogKind.Action undoAnswer() {
        return onRecord("undo_answer", "Takes back an answer that was just written down. What changed since stays.", Map.of(
                        HELPER, prop(TEXT, "The same helper."),
                        BEFORE, prop("object", "before from write_answer, unchanged.")),
                List.of(HELPER, BEFORE), "Run write_answer again.", (id, in) -> {
                    Map<String, JsonNode> fields = new LinkedHashMap<>();
                    in.path(BEFORE).properties().forEach(entry -> fields.put(entry.getKey(), entry.getValue()));
                    AnswerUndo undo = support.valid(support.merge().merge(Map.of(), AnswerUndo.class, fields));
                    if (!id.equals(undo.obstacleId()) || !helperId(in).equals(undo.helperId())) {
                        throw new McpToolException("before belongs to another obstacle or helper.");
                    }
                    answers.undo(undo);
                    return changed(id);
                });
    }

    // ---------------------------------------------------------------- plan the work

    private McpCatalogKind.Action makeStep() {
        Map<String, Object> inputs = new LinkedHashMap<>();
        inputs.put(TITLE, prop(TEXT, "The new step, such as \"Find a mentor for statistics\"."));
        inputs.put("target_date", prop(TEXT, "Its target date, YYYY-MM-DD."));
        inputs.put("description", prop(TEXT, "Optional details."));
        inputs.put(OWNER, prop(TEXT, "Default the user."));
        inputs.put(PRIORITY, enumProp("Default MEDIUM.", names(Priority.values())));
        inputs.put("goal", prop(TEXT, "Goal code or id; only needed when the obstacle is on no live step."));
        inputs.put("gap_kind", enumProp("What is missing. Default the obstacle's type.", names(ObstacleType.values())));
        inputs.put("find_partner", prop("boolean", "true also adds a partner To Contact."));
        inputs.put("partner_name", prop(TEXT, "With find_partner: the name, when known."));
        inputs.put("partner_support_type", enumProp("With find_partner: default what fits the gap.", names(PartnerSupportType.values())));
        return onRecord("make_step", "Turns the obstacle into a step that finds the help, just before the step it blocks. The obstacle "
                        + "moves to the new step and is In Progress.", inputs, List.of(TITLE, "target_date"),
                "Move the obstacle back with update_obstacle, then archive the new step (and partner).", (id, in) -> {
                    live(id);
                    String goal = optionalText(in, "goal");
                    ObstacleType gap = optionalEnum(in, "gap_kind", ObstacleType.class);
                    GapStepResponse made = gapSteps.createFromObstacle(id, support.valid(new GapStepRequest(
                            goal == null ? null : support.resolveGoal(goal).id(), text(in, TITLE), optionalText(in, "description"), owner(in),
                            McpSupport.priority(in), optionalDate(in, "target_date"), gap == null ? null : gap.name(),
                            Boolean.TRUE.equals(optionalBoolean(in, "find_partner")), optionalText(in, "partner_name"),
                            optionalEnum(in, "partner_support_type", PartnerSupportType.class))));
                    Map<String, Object> answer = changed(id);
                    answer.put("step", support.stepSummary(made.step()));
                    if (made.partner() != null) {
                        answer.put("partner", support.summary(McpKind.PARTNER, made.partner()));
                    }
                    return answer;
                });
    }

    private McpCatalogKind.Action addAction() {
        Map<String, Object> inputs = new LinkedHashMap<>();
        inputs.put(HELPER, prop(TEXT, "Helper code or id, on this obstacle."));
        inputs.put("kind", enumProp("A task on the obstacle's step, or a step before it.", names(HelperActionRequest.Kind.values())));
        inputs.put(TITLE, prop(TEXT, "What to do, such as \"Call Dara\"."));
        inputs.put("date", prop(TEXT, "Due or target date, YYYY-MM-DD."));
        inputs.put(OWNER, prop(TEXT, "Default the user."));
        inputs.put(PRIORITY, enumProp("Default MEDIUM.", names(Priority.values())));
        return onRecord("add_action", "Adds a task or step that acts on one helper. A helper To ask becomes Asked, and the help status "
                        + "then follows the work.", inputs, List.of(HELPER, "kind", TITLE, "date"),
                "Archive the new task or step, and set the help status back with link_helper.", (id, in) -> {
                    live(id);
                    helperActions.createAction(id, helperId(in), support.valid(new HelperActionRequest(
                            optionalEnum(in, "kind", HelperActionRequest.Kind.class), text(in, TITLE), owner(in),
                            McpSupport.priority(in), optionalDate(in, "date"))));
                    return changed(id);
                });
    }

    private McpCatalogKind.Action releaseExpectation() {
        return onRecord("release_expectation", "For a conflict with a person: marks that the user let go of what they expected.", Map.of(),
                List.of(), "It cannot be taken back: say so first.", (id, in) -> {
                    if (live(id).obstacleType() != ObstacleType.PARTNER) {
                        throw new McpToolException("Only an obstacle of type PARTNER has an expectation to let go of.");
                    }
                    obstacles.releaseExpectation(id);
                    return changed(id);
                });
    }

    // ------------------------------------------------------------------- shared

    /** The app offers no work on an archived obstacle. */
    private ObstacleResponse live(Long id) {
        ObstacleResponse obstacle = view.get(id);
        if (obstacle.archived()) {
            throw new McpToolException(ARCHIVED);
        }
        return obstacle;
    }

    private Long helperId(JsonNode in) {
        return support.records().id(support.records().find(McpKind.HELPER, text(in, HELPER)));
    }

    private String owner(JsonNode in) {
        return Objects.requireNonNullElseGet(optionalText(in, OWNER), support::defaultOwner);
    }

    /** BR-148-02: an action answers the obstacle from the same fixed fields as a read, never the app's whole response. */
    private Map<String, Object> changed(Long id) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put(OBSTACLE, view.full(view.fresh(id)));
        return answer;
    }
}
