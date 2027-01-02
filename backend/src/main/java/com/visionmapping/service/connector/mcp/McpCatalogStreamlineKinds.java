package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.clearableEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalInt;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalNumber;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredLong;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.NOT_UNDONE;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onKind;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.text;

import com.visionmapping.dto.request.StreamlineRequests;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.enums.AutomationChoice;
import com.visionmapping.entity.enums.BeliefBasis;
import com.visionmapping.entity.enums.CostUnit;
import com.visionmapping.entity.enums.LimitSource;
import com.visionmapping.entity.enums.RepeatCadence;
import com.visionmapping.entity.enums.RequirementSource;
import com.visionmapping.entity.enums.SpeedLever;
import com.visionmapping.entity.enums.StreamlineStageState;
import com.visionmapping.entity.enums.StreamlineStatus;
import com.visionmapping.entity.enums.StreamlineVerdict;
import com.visionmapping.exception.StreamlineOpenException;
import com.visionmapping.service.StreamlineBatchService;
import com.visionmapping.service.StreamlineGroundService;
import com.visionmapping.service.StreamlineReviewService;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.BiFunction;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V147 phase 3 (FR-147-17 to FR-147-26): the whole Streamline review in
 * conversation: suggestions, the size check, Boil it down and the five stages,
 * with the same services and rules as the app. The app's own AI is never called
 * here: Claude does that thinking with the person.
 */
@Component
@RequiredArgsConstructor
public class McpCatalogStreamlineKinds implements McpCatalogContributor {

    static final List<String> STAGES = List.of("question", "delete", "simplify", "speed up", "automate");
    private static final List<String> STAGE_QUESTIONS = List.of(
            "For each item: who asked for it, and is it needed?",
            "For each item left: cut it, merge it into another, or keep it. Say why you keep one that was judged not needed.",
            "What can be smaller: scope, owner, hours, or a complex step made simple? Not every item needs a change.",
            "What can go faster: less waiting, work side by side, smaller batches? Set a target in days if it helps.",
            "What can repeat by itself, remind, or be handed over? What stays by hand?");
    private static final List<String> STAGE_ACTIONS = List.of("update_item or answer_many", "delete_item, merge_item or update_item with keep",
            "simplify_item", "update_item with speed_levers, and set_target", "repeat_item, or update_item with automation");
    private static final String ITEM = "item_id";
    private static final String ITEM_IS = "The item: its id from get_record, or its S- or T- code.";
    private static final String CONFIRM_EMPTY = "confirm_empty";
    private static final String FIELDS = "fields";
    private static final String STAGE = "stage";
    private static final String TITLE = "title";
    private static final String STRING = "string";
    private static final String BOOLEAN = "boolean";
    private static final String REASON = "reason";

    private final StreamlineReviewService streamline;
    private final StreamlineBatchService batches;
    private final StreamlineGroundService ground;
    private final McpSupport support;

    @Override
    public int order() {
        return 39;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(reviewKind(), groundKind(), candidateKind());
    }

    /** FR-147-17: what a review of a goal or step would cover, before it starts. */
    Object preview(String code) {
        McpRecords.Found found = support.records().findByCode(code);
        Long id = support.records().id(found.record());
        return switch (found.kind()) {
            case GOAL -> streamline.preview(id, null);
            case STEP -> streamline.preview(null, id);
            default -> throw new McpToolException("Give a goal (G-) or step (S-) code.");
        };
    }

    // ------------------------------------------------------------------ the review

    private McpCatalogKind reviewKind() {
        Map<String, Object> item = Map.of(ITEM, prop(STRING, ITEM_IS));
        Map<String, Object> stage = Map.of(STAGE, prop("integer", "The stage, 1 to 5: question, delete, simplify, speed up, automate."));
        Object confirmEmpty = prop(BOOLEAN, "true only after the user agreed that the goal or step may be left with nothing open.");
        return McpCatalogKind.builder()
                .name("streamline_review").store("STREAMLINE").label("Streamline review")
                .description("A five-stage review of a goal or step (V27): question every requirement, delete, simplify, speed "
                        + "up, then automate. Go stage by stage with the user and save each answer; the view next says what to do now. "
                        + "A review may start with Boil it down: kind streamline_ground, with the same id. Check the size first with "
                        + "get_insight view streamline_preview.")
                .list(query -> streamline.list())
                .get(streamline::get)
                .views(Map.of("next", id -> next(streamline.get(id)),
                        "summary", id -> streamline.get(id).summary(),
                        "batches", id -> batches.recent(id, null)))
                .actions(actions(
                        onKind("start", "Starts a review of one goal or one step.", Map.of(
                                        "goal", prop(STRING, "The goal's code, or leave out and give step."),
                                        "step", prop(STRING, "The step's code."),
                                        "boil_it_down", prop(BOOLEAN, "true starts with Boil it down, for big, new or stuck work.")),
                                List.of(), "Undo with the cancel action.", (id, in) -> start(in)),
                        onRecord("update_item", "Saves the answers for one item.", with(item, FIELDS, itemFields()),
                                List.of(ITEM, FIELDS), NOT_UNDONE, onItem((id, itemId, in) ->
                                        streamline.updateItem(id, itemId, answers(in.path(FIELDS))))),
                        onRecord("answer_many", "Stage 1: saves the same answers for several items.", questionInputs(Map.of(
                                        "item_ids", list("The items' ids or codes."))), List.of("item_ids"), NOT_UNDONE, this::answerMany),
                        onRecord("delete_item", "Stage 2: cuts an item from the plan by archiving it; a step goes with its tasks.",
                                with(item, CONFIRM_EMPTY, confirmEmpty), List.of(ITEM), "Undo with restore_item.",
                                onItem((id, itemId, in) -> streamline.deleteItem(id, itemId,
                                        new StreamlineRequests.Delete(isTrue(in, CONFIRM_EMPTY))))),
                        onRecord("merge_item", "Stage 2: merges an item into another of the same kind and archives it. A step's open tasks move too.",
                                with(with(item, "into", prop(STRING, "The item it goes into: id or code.")), CONFIRM_EMPTY, confirmEmpty),
                                List.of(ITEM, "into"), "restore_item brings the item back, but what moved into the other item stays there. "
                                        + "To take all of it back, merge with apply_batch and use undo_batch.", this::merge),
                        onRecord("restore_item", "Brings a cut item back.", item, List.of(ITEM), NOT_UNDONE,
                                onItem((id, itemId, in) -> streamline.restoreItem(id, itemId))),
                        onRecord("simplify_item", "Stage 3: makes a step or task smaller; only the fields sent change.",
                                simplifyInputs(item), List.of(ITEM), NOT_UNDONE, onItem((id, itemId, in) ->
                                        streamline.simplify(id, itemId, simplify(in)))),
                        onRecord("set_target", "Stage 4: sets the target cycle time in days.",
                                Map.of("target_cycle_days", prop("number", "Days.")), List.of("target_cycle_days"), NOT_UNDONE,
                                (id, in) -> brief(streamline.setTarget(id, support.valid(new StreamlineRequests.Target(
                                        optionalNumber(in, "target_cycle_days")))), null)),
                        onRecord("repeat_item", "Stage 5: makes a task come back on a schedule.", with(with(item,
                                        "cadence", enumProp("How often.", names(RepeatCadence.values()))),
                                        "first_due", prop(STRING, "Optional first due date, YYYY-MM-DD.")), List.of(ITEM, "cadence"),
                                "Stop it with kind repeat_rule, action stop.", onItem((id, itemId, in) -> streamline.repeat(id, itemId,
                                        support.valid(new StreamlineRequests.Repeat(optionalEnum(in, "cadence", RepeatCadence.class),
                                                optionalDate(in, "first_due")))))),
                        onRecord("apply_batch", "Saves up to 50 agreed actions of the current stage at once, all or none.",
                                with(stage, "actions", list("Objects of type (UPDATE, DELETE, MERGE, SIMPLIFY or REPEAT) and item_id, with: fields "
                                        + "for UPDATE; into for MERGE; title, description, owner, estimated_hours, mark_simple, note for "
                                        + "SIMPLIFY; cadence for REPEAT.", "object")), List.of(STAGE, "actions"),
                                "Undo with undo_batch while this stage is current, for 24 hours.", this::applyBatch),
                        onRecord("undo_batch", "Takes a batch back; an item changed since is left as it is.",
                                Map.of("batch_id", prop("integer", "From apply_batch or the view batches.")), List.of("batch_id"),
                                "Apply the batch again.", this::undoBatch),
                        onRecord("complete_stage", "Completes a stage and moves on.", stage, List.of(STAGE), NOT_UNDONE,
                                (id, in) -> brief(streamline.completeStage(id, stage(in)), null)),
                        onRecord("not_needed", "Skips a stage with a reason.", with(stage, REASON,
                                        prop(STRING, "Why the stage is not needed, 10 letters or more.")), List.of(STAGE, REASON), NOT_UNDONE,
                                (id, in) -> brief(streamline.notNeeded(id, stage(in),
                                        support.valid(new StreamlineRequests.NotNeeded(text(in, REASON)))), null)),
                        onRecord("abandon", "Stops the review, keeping what was saved.", Map.of(), List.of(), NOT_UNDONE,
                                (id, in) -> brief(streamline.abandon(id), null)),
                        onRecord("cancel", "Cancels a review started by mistake; only before anything is answered, otherwise use abandon.",
                                Map.of(), List.of(), NOT_UNDONE, (id, in) -> brief(streamline.cancel(id), null))))
                .build();
    }

    private Object start(JsonNode inputs) {
        String goal = optionalText(inputs, "goal");
        String step = optionalText(inputs, "step");
        if ((goal == null) == (step == null)) {
            throw new McpToolException("Give goal or step, not both.");
        }
        try {
            return brief(streamline.start(new StreamlineRequests.Start(goal == null ? null : support.resolveGoal(goal).id(),
                    step == null ? null : support.resolveStep(step).id(), null, null, isTrue(inputs, "boil_it_down"))), null);
        } catch (StreamlineOpenException open) {
            throw new McpToolException("This already has an open Streamline review, id " + open.getOpenReviewId()
                    + ". Continue it with get_record (kind streamline_review, view next), or stop it with abandon if the user wants that.");
        }
    }

    private Object merge(Long reviewId, JsonNode inputs) {
        StreamlineResponses.Review review = streamline.get(reviewId);
        Long from = itemId(review, text(inputs, ITEM));
        return brief(streamline.mergeItem(reviewId, from, new StreamlineRequests.Merge(itemId(review, text(inputs, "into")),
                isTrue(inputs, CONFIRM_EMPTY))), from);
    }

    private Object answerMany(Long reviewId, JsonNode inputs) {
        StreamlineResponses.Review review = streamline.get(reviewId);
        List<Long> ids = new ArrayList<>();
        inputs.path("item_ids").forEach(ref -> ids.add(itemId(review, ref.asString(""))));
        StreamlineRequests.BulkQuestion request = support.valid(new StreamlineRequests.BulkQuestion(ids,
                sentText(inputs, "requirement_owner"), optionalEnum(inputs, "requirement_source", RequirementSource.class),
                sentText(inputs, "why_needed"), optionalEnum(inputs, "verdict", StreamlineVerdict.class),
                optionalBoolean(inputs, "owner_unnamed")));
        return brief(streamline.bulkQuestion(reviewId, request), null);
    }

    /** D-147-2: all or none. The refusal rolls the whole call back, so nothing of the batch is kept. */
    private Object applyBatch(Long reviewId, JsonNode inputs) {
        StreamlineResponses.Review review = streamline.get(reviewId);
        List<StreamlineRequests.BatchAction> list = new ArrayList<>();
        for (JsonNode action : inputs.path("actions")) {
            list.add(batchAction(review, action, list.size() + 1));
        }
        StreamlineResponses.BatchResult result = batches.apply(reviewId, support.valid(
                new StreamlineRequests.ApplyBatch(stage(inputs), list)));
        if (result.failedAtPosition() != null) {
            throw new McpToolException("Nothing was saved: action " + result.failedAtPosition() + " was refused. " + result.error());
        }
        Map<String, Object> answer = brief(result.review(), null);
        answer.put("batch_id", result.batchId());
        answer.put("applied", result.applied());
        return answer;
    }

    private StreamlineRequests.BatchAction batchAction(StreamlineResponses.Review review, JsonNode action, int position) {
        String where = "action " + position;
        if (!action.isObject()) {
            throw new McpToolException(where + " must be an object.");
        }
        String type = text(action, "type").toUpperCase(Locale.ROOT);
        List<String> allowed = new ArrayList<>(List.of("type", ITEM));
        switch (type) {
            case "UPDATE" -> allowed.add(FIELDS);
            case "MERGE" -> allowed.add("into");
            case "SIMPLIFY" -> allowed.addAll(SIMPLIFY_FIELDS);
            case "REPEAT" -> allowed.add("cadence");
            case "DELETE" -> { }
            default -> throw new McpToolException(where + ": type must be UPDATE, DELETE, MERGE, SIMPLIFY or REPEAT.");
        }
        McpInputCheck.checkFields(allowed, action, where);
        return new StreamlineRequests.BatchAction(type, itemId(review, text(action, ITEM)),
                "UPDATE".equals(type) ? answers(action.path(FIELDS)) : null,
                "MERGE".equals(type) ? itemId(review, text(action, "into")) : null,
                "SIMPLIFY".equals(type) ? simplify(action) : null, optionalEnum(action, "cadence", RepeatCadence.class));
    }

    private Object undoBatch(Long reviewId, JsonNode inputs) {
        StreamlineResponses.UndoResult result = batches.undo(reviewId, requiredLong(inputs, "batch_id"));
        Map<String, Object> answer = brief(result.review(), null);
        answer.put("undone", result.undone());
        answer.put("left_as_they_are", result.skipped());
        return answer;
    }

    // ------------------------------------------------------------- items and answers

    private static final List<String> ITEM_FIELDS = McpRecordMerge.fields(StreamlineRequests.UpdateItem.class).stream()
            .map(McpSupport::snake).toList();
    private static final List<String> SIMPLIFY_FIELDS = McpRecordMerge.fields(StreamlineRequests.Simplify.class).stream()
            .map(McpSupport::snake).toList();

    private static Object itemFields() {
        return prop("object", "Only the fields to set. Stage 1: requirement_owner, requirement_source (" + words(RequirementSource.values())
                + "), owner_unnamed (true for a role, not a person), partner_id, why_needed, verdict (" + words(StreamlineVerdict.values())
                + "). Stage 2: keep (true), keep_reason. Stage 4: speed_levers, a list of " + words(SpeedLever.values())
                + ". Stage 5: automation (REMIND, DELEGATE, MANUAL; use repeat_item for REPEAT), remind_cadence ("
                + words(RepeatCadence.values()) + "), remind_day (weekday 1 to 7, or day of the month 1 to 28), delegate_partner_id. "
                + "A partner may be a P- code.");
    }

    private static String words(Enum<?>[] values) {
        return String.join(", ", names(values));
    }

    /** FR-147-02: an unknown answer is refused by name; a partner may be given by code. */
    private StreamlineRequests.UpdateItem answers(JsonNode fields) {
        if (!fields.isObject() || fields.isEmpty()) {
            throw new McpToolException("Give at least one answer in fields.");
        }
        Map<String, Object> changes = new LinkedHashMap<>();
        McpInputCheck.checkFields(ITEM_FIELDS, fields, "a Streamline item");
        fields.properties().forEach(entry -> changes.put(McpRecordTools.camel(entry.getKey()),
                entry.getKey().endsWith("partner_id") && entry.getValue().isString() && !entry.getValue().asString("").isBlank()
                        ? support.records().id(support.records().find(McpKind.PARTNER, entry.getValue().asString("")))
                        : entry.getValue()));
        if (AutomationChoice.REPEAT.name().equals(fields.path("automation").asString(""))) {
            throw new McpToolException("Use repeat_item to make a task repeat: it needs how often.");
        }
        return support.valid(support.merge().merge(Map.of(), StreamlineRequests.UpdateItem.class, changes));
    }

    private static Map<String, Object> questionInputs(Map<String, Object> first) {
        Map<String, Object> inputs = new LinkedHashMap<>(first);
        inputs.put("requirement_owner", prop(STRING, "Who asked for it, by name."));
        inputs.put("requirement_source", enumProp("Where it comes from.", names(RequirementSource.values())));
        inputs.put("owner_unnamed", prop(BOOLEAN, "true when it is a role or organisation, not a person."));
        inputs.put("why_needed", prop(STRING, "Why it is needed."));
        inputs.put("verdict", enumProp("Is it needed?", names(StreamlineVerdict.values())));
        return inputs;
    }

    private static Map<String, Object> simplifyInputs(Map<String, Object> item) {
        Map<String, Object> inputs = new LinkedHashMap<>(item);
        inputs.put(TITLE, prop(STRING, "A shorter or clearer title."));
        inputs.put("description", prop(STRING, "A smaller scope; \"\" clears it."));
        inputs.put("owner", prop(STRING, "Who does it."));
        inputs.put("estimated_hours", prop("number", "New hours."));
        inputs.put("mark_simple", prop(BOOLEAN, "true: a complex step is simple now."));
        inputs.put("note", prop(STRING, "What was made simpler."));
        return inputs;
    }

    private StreamlineRequests.Simplify simplify(JsonNode in) {
        return support.valid(new StreamlineRequests.Simplify(optionalText(in, TITLE), sentText(in, "description"), optionalText(in, "owner"),
                optionalNumber(in, "estimated_hours"), optionalBoolean(in, "mark_simple"), sentText(in, "note")));
    }

    /** An action on one item of a review; the answer shows that item as it is now. */
    @FunctionalInterface
    private interface ItemAction {
        StreamlineResponses.Review run(Long reviewId, Long itemId, JsonNode inputs);
    }

    private BiFunction<Long, JsonNode, Object> onItem(ItemAction action) {
        return (id, in) -> {
            Long itemId = itemId(streamline.get(id), text(in, ITEM));
            return brief(action.run(id, itemId, in), itemId);
        };
    }

    /** FR-147-19: an item by its id, or by the code of its step or task. */
    private static Long itemId(StreamlineResponses.Review review, String ref) {
        Long id = McpArgs.parseId(ref);
        return review.items().stream()
                .filter(item -> id != null ? id.equals(item.id()) : ref.strip().equalsIgnoreCase(item.code()))
                .map(StreamlineResponses.Item::id).findFirst()
                .orElseThrow(() -> McpToolException.notFound("No item of this review matches \"" + ref
                        + "\". Use get_record with kind streamline_review to see them."));
    }

    // ------------------------------------------------------------------ short answers

    /** FR-147-24: where the review is, what is left and the item that changed. */
    private Map<String, Object> brief(StreamlineResponses.Review review, @Nullable Long changed) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("id", review.id());
        answer.put("code", review.code());
        answer.put("about", review.anchorCode() + " " + review.anchorTitle());
        answer.put("status", review.status().name());
        review.items().stream().filter(item -> item.id().equals(changed)).findFirst().ifPresent(item -> answer.put("item", view(item)));
        if (review.status() == StreamlineStatus.OPEN) {
            if (groundPending(review)) {
                answer.put(STAGE, "boil it down");
                answer.put("still_needs", Objects.requireNonNull(review.ground()).missing());
            } else {
                StreamlineResponses.Stage now = review.stages().get(review.currentStage() - 1);
                answer.put(STAGE, now.number() + " " + STAGES.get(now.number() - 1));
                answer.put("handled", now.handled());
                answer.put("of", now.total());
                answer.put("left", now.left().stream().map(id -> code(review, id)).toList());
            }
        }
        answer.put("link", support.frontendUrl() + "/streamline/" + review.id());
        return answer;
    }

    /** FR-147-23: what to do now, in the words of the stage. */
    private Object next(StreamlineResponses.Review review) {
        Map<String, Object> answer = brief(review, null);
        if (review.status() != StreamlineStatus.OPEN) {
            answer.put("next", "This review is closed. The view summary shows its result.");
            return answer;
        }
        if (groundPending(review)) {
            answer.put("next", "Work out the real goal, the beliefs behind it and at least one new answer, with the actions of kind "
                    + "streamline_ground and this id. Then run its complete action, or not_needed with a reason.");
            return answer;
        }
        int number = review.currentStage();
        StreamlineResponses.Stage stage = review.stages().get(number - 1);
        answer.put("ask", STAGE_QUESTIONS.get(number - 1));
        answer.put("use", STAGE_ACTIONS.get(number - 1));
        answer.put("left", review.items().stream().filter(item -> stage.left().contains(item.id())).limit(McpArgs.MAX_LIST)
                .map(this::view).toList());
        answer.put("next", stage.required() && !stage.left().isEmpty()
                ? "Every item left needs an answer before complete_stage " + number + "."
                : "Run complete_stage " + number + " when the user is ready" + (stage.required() ? "." : "; items may be left as they are."));
        return answer;
    }

    private static boolean groundPending(StreamlineResponses.Review review) {
        return review.ground() != null && review.ground().state() == StreamlineStageState.PENDING;
    }

    private static String code(StreamlineResponses.Review review, Long itemId) {
        return review.items().stream().filter(item -> item.id().equals(itemId)).map(StreamlineResponses.Item::code).findFirst()
                .orElse(String.valueOf(itemId));
    }

    /** A record without its empty fields. */
    private Map<String, Object> view(Object record) {
        Map<String, Object> view = new LinkedHashMap<>();
        support.merge().tree(record).properties().forEach(entry -> {
            JsonNode value = entry.getValue();
            if (!value.isNull() && !(value.isArray() && value.isEmpty()) && !(value.isBoolean() && !value.booleanValue())) {
                view.put(McpSupport.snake(entry.getKey()), value);
            }
        });
        return view;
    }

    // ------------------------------------------------------------------ Boil it down

    private McpCatalogKind groundKind() {
        Map<String, Object> entry = Map.of("what", enumProp("Which answer.", List.of("belief", "part", "option")),
                "entry_id", prop("integer", "Its id, from get_record."));
        return McpCatalogKind.builder()
                .name("streamline_ground").store("GROUND").label("Boil it down")
                .description("Boil it down (V82), before stage 1 of a Streamline review: the real goal, at least 3 beliefs marked checked or "
                        + "inherited, the parts and their cost, and new answers to test small. The id is the review's. Start the review with "
                        + "boil_it_down true.")
                .list(query -> streamline.list().stream().filter(review -> review.status() == StreamlineStatus.OPEN).toList())
                .get(id -> groundView(streamline.get(id)))
                .actions(actions(
                        onRecord("save_goal", "Saves the real goal and the usual cost; only the fields sent change.", Map.of(
                                        "real_goal", prop(STRING, "What this is really for; \"\" clears it."),
                                        "usual_cost", prop("number", "What it usually costs; null clears it."),
                                        "cost_unit", clearableEnum("Money or hours.", names(CostUnit.values()))),
                                List.of(), NOT_UNDONE, this::saveGoal),
                        onRecord("save_belief", "Adds a belief, or changes one when belief_id is given.", beliefInputs(), List.of(),
                                "Take a new one away with remove.", this::saveBelief),
                        onRecord("save_part", "Adds a part and its cost, or changes one when part_id is given.", Map.of(
                                        "part_id", prop("integer", "Only to change one."), "name", prop(STRING, "The part."),
                                        "cost", prop("number", "Its cost in the same unit.")),
                                List.of(), "Take a new one away with remove.", this::savePart),
                        onRecord("save_option", "Adds a new answer, or changes one when option_id is given.", Map.of(
                                        "option_id", prop("integer", "Only to change one."), "text", prop(STRING, "The new answer."),
                                        "nobody_uses", prop(BOOLEAN, "true when nobody the user knows does it this way.")),
                                List.of(), "Take a new one away with remove.", this::saveOption),
                        onRecord("remove", "Takes a belief, part or new answer off the list.", entry, List.of("what", "entry_id"),
                                "Undo with restore and the same entry_id.", (id, in) -> put(id, in, true)),
                        onRecord("restore", "Brings a removed belief, part or new answer back.", entry, List.of("what", "entry_id"),
                                "Undo with remove.", (id, in) -> put(id, in, false)),
                        onRecord("order_beliefs", "Sets the order of the beliefs.", Map.of("belief_ids",
                                        list("Every belief's id once, in the new order.", "integer")), List.of("belief_ids"), NOT_UNDONE,
                                (id, in) -> {
                                    List<Long> ids = new ArrayList<>();
                                    in.path("belief_ids").forEach(each -> ids.add(each.asLong(0)));
                                    return groundView(ground.orderBeliefs(id, support.valid(new StreamlineRequests.Order(ids))));
                                }),
                        onRecord("test_option", "Puts a small test of a new answer in the plan: a task, or a new step of the goal when no step is given.",
                                Map.of("option_id", prop("integer", "The new answer's id."), "due_date", prop(STRING, "YYYY-MM-DD."),
                                        "step", prop(STRING, "Optional: the step of this goal to put the test on.")),
                                List.of("option_id", "due_date"), "Archive the new task or step with archive_item.", this::testOption),
                        onRecord("complete", "Finishes Boil it down and opens stage 1.", Map.of(), List.of(), NOT_UNDONE,
                                (id, in) -> brief(ground.complete(id), null)),
                        onRecord("not_needed", "Skips Boil it down with a reason.", Map.of(REASON,
                                        prop(STRING, "Why it is not needed, 10 letters or more.")), List.of(REASON), NOT_UNDONE,
                                (id, in) -> brief(ground.notNeeded(id, support.valid(new StreamlineRequests.NotNeeded(text(in, REASON)))), null))))
                .build();
    }

    private static Map<String, Object> beliefInputs() {
        return Map.of("belief_id", prop("integer", "Only to change one."),
                "text", prop(STRING, "The belief, such as \"The bank needs three meetings\"."),
                "basis", clearableEnum("Checked, or taken over from others?", names(BeliefBasis.values())),
                "limit", prop(BOOLEAN, "true when it sets a limit on what can be done."),
                "limit_source", clearableEnum("Where the limit comes from.", names(LimitSource.values())),
                "owner_name", prop(STRING, "The person who set a limit from a PERSON."),
                "owner_unnamed", prop(BOOLEAN, "true when it is a role, not a person."),
                ITEM, prop(STRING, "Optional: the step or task it is about; \"\" clears it. " + ITEM_IS));
    }

    private Map<String, Object> groundView(StreamlineResponses.Review review) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("id", review.id());
        answer.put("code", review.code());
        answer.put("about", review.anchorCode() + " " + review.anchorTitle());
        if (review.ground() == null) {
            answer.put("note", "This review started before Boil it down, so it has no Boil it down stage.");
            return answer;
        }
        answer.putAll(view(review.ground()));
        return answer;
    }

    private StreamlineResponses.Ground groundOf(Long reviewId) {
        StreamlineResponses.Ground found = streamline.get(reviewId).ground();
        if (found == null) {
            throw new McpToolException("This review started before Boil it down, so it has no Boil it down stage.");
        }
        return found;
    }

    private Object saveGoal(Long reviewId, JsonNode in) {
        StreamlineResponses.Ground now = groundOf(reviewId);
        return groundView(ground.saveGround(reviewId, support.valid(new StreamlineRequests.Ground(
                in.has("real_goal") ? optionalText(in, "real_goal") : now.realGoal(),
                in.has("usual_cost") ? optionalNumber(in, "usual_cost") : now.usualCost(),
                in.has("cost_unit") ? optionalEnum(in, "cost_unit", CostUnit.class) : now.costUnit()))));
    }

    private Object saveBelief(Long reviewId, JsonNode in) {
        StreamlineResponses.Review review = streamline.get(reviewId);
        StreamlineResponses.Ground now = groundOf(reviewId);
        StreamlineResponses.Belief was = in.hasNonNull("belief_id") ? entry(now.beliefs(), StreamlineResponses.Belief::id,
                requiredLong(in, "belief_id"), "belief") : new StreamlineResponses.Belief(null, null, null, false, null, null, false, null, null);
        String item = optionalText(in, ITEM);
        StreamlineRequests.Belief request = support.valid(new StreamlineRequests.Belief(
                in.has("text") ? optionalText(in, "text") : was.text(),
                in.has("basis") ? optionalEnum(in, "basis", BeliefBasis.class) : was.basis(),
                in.has("limit") ? isTrue(in, "limit") : was.limit(),
                in.has("limit_source") ? optionalEnum(in, "limit_source", LimitSource.class) : was.limitSource(),
                in.has("owner_name") ? optionalText(in, "owner_name") : was.ownerName(),
                in.has("owner_unnamed") ? isTrue(in, "owner_unnamed") : was.ownerUnnamed(),
                !in.has(ITEM) ? was.itemId() : item == null ? null : itemId(review, item)));
        return groundView(was.id() == null ? ground.addBelief(reviewId, request) : ground.updateBelief(reviewId, was.id(), request));
    }

    private Object savePart(Long reviewId, JsonNode in) {
        StreamlineResponses.Ground now = groundOf(reviewId);
        StreamlineResponses.Part was = in.hasNonNull("part_id") ? entry(now.parts(), StreamlineResponses.Part::id,
                requiredLong(in, "part_id"), "part") : new StreamlineResponses.Part(null, null, null);
        StreamlineRequests.Part request = support.valid(new StreamlineRequests.Part(in.has("name") ? optionalText(in, "name") : was.name(),
                in.has("cost") ? optionalNumber(in, "cost") : was.cost()));
        return groundView(was.id() == null ? ground.addPart(reviewId, request) : ground.updatePart(reviewId, was.id(), request));
    }

    private Object saveOption(Long reviewId, JsonNode in) {
        StreamlineResponses.Ground now = groundOf(reviewId);
        StreamlineResponses.Option was = in.hasNonNull("option_id") ? entry(now.options(), StreamlineResponses.Option::id,
                requiredLong(in, "option_id"), "new answer")
                : new StreamlineResponses.Option(null, null, false, null, null, null, null, null);
        StreamlineRequests.Option request = support.valid(new StreamlineRequests.Option(
                in.has("text") ? optionalText(in, "text") : was.text(), in.has("nobody_uses") ? isTrue(in, "nobody_uses") : was.nobodyUses()));
        return groundView(was.id() == null ? ground.addOption(reviewId, request) : ground.updateOption(reviewId, was.id(), request));
    }

    private static <T> T entry(List<T> all, java.util.function.Function<T, Long> id, Long wanted, String label) {
        return all.stream().filter(each -> wanted.equals(id.apply(each))).findFirst()
                .orElseThrow(() -> McpToolException.notFound("No " + label + " of this review has the id " + wanted + "."));
    }

    private Object put(Long reviewId, JsonNode in, boolean away) {
        Long id = requiredLong(in, "entry_id");
        return groundView(switch (text(in, "what").toLowerCase(Locale.ROOT)) {
            case "belief" -> away ? ground.archiveBelief(reviewId, id) : ground.restoreBelief(reviewId, id);
            case "part" -> away ? ground.archivePart(reviewId, id) : ground.restorePart(reviewId, id);
            case "option" -> away ? ground.archiveOption(reviewId, id) : ground.restoreOption(reviewId, id);
            default -> throw new McpToolException("what must be belief, part or option.");
        });
    }

    private Object testOption(Long reviewId, JsonNode in) {
        String step = optionalText(in, "step");
        return groundView(ground.testOption(reviewId, requiredLong(in, "option_id"), support.valid(new StreamlineRequests.OptionTest(
                optionalDate(in, "due_date"), step == null ? null : support.resolveStep(step).id()))));
    }

    // ------------------------------------------------------------------ suggestions

    private McpCatalogKind candidateKind() {
        Map<String, Object> which = Map.of("item", prop(STRING, "The goal (G-) or step (S-) code."),
                REASON, prop(STRING, "The suggestion's reason, as list_records shows it, such as CYCLE_TIME_DOUBLED."));
        return McpCatalogKind.builder()
                .name("streamline_candidate").store("SLPICK").label("Streamline suggestion")
                .description("Goals and steps worth a Streamline review, and why. get_record also shows the ones put aside with Not now.")
                .key(McpCatalogKind.Key.SINGLE)
                .list(query -> streamline.candidates())
                .get(id -> Map.of("suggestions", streamline.candidates(), "not_now", streamline.dismissals()))
                .actions(actions(
                        onKind("dismiss", "Not now: hides a suggestion for 90 days.", which, List.of("item", REASON),
                                "Undo with undo_dismiss.", (id, in) -> {
                                    StreamlineRequests.Dismissals chosen = dismissal(in);
                                    requireSuggested(chosen.dismissals().get(0));
                                    streamline.dismiss(chosen);
                                    return Map.of("suggestions", streamline.candidates());
                                }),
                        onKind("undo_dismiss", "Shows a hidden suggestion again.", which, List.of("item", REASON), "Undo with dismiss.",
                                (id, in) -> {
                                    streamline.undoDismissals(dismissal(in));
                                    return Map.of("suggestions", streamline.candidates());
                                })))
                .build();
    }

    /** A mistyped reason would hide nothing, and nobody would notice. */
    private void requireSuggested(StreamlineRequests.Dismissal chosen) {
        if (streamline.candidates().stream().noneMatch(each -> each.anchorType().equals(chosen.anchorType())
                && each.anchorId().equals(chosen.anchorId()) && each.reason().equals(chosen.rule()))) {
            throw new McpToolException("That is not a suggestion now. Use list_records with kind streamline_candidate to see them.");
        }
    }

    private StreamlineRequests.Dismissals dismissal(JsonNode in) {
        String code = text(in, "item");
        Object record = support.records().findByCode(code).record();
        if (!(record instanceof GoalResponse) && !(record instanceof VisionStepResponse)) {
            throw new McpToolException("Give a goal (G-) or step (S-) code.");
        }
        return support.valid(new StreamlineRequests.Dismissals(List.of(new StreamlineRequests.Dismissal(
                record instanceof GoalResponse ? "GOAL" : "STEP", support.records().id(record), text(in, REASON)))));
    }

    // ------------------------------------------------------------------ support

    private static int stage(JsonNode inputs) {
        Integer stage = optionalInt(inputs, STAGE);
        if (stage == null || stage < 1 || stage > STAGES.size()) {
            throw new McpToolException("stage must be 1 to 5.");
        }
        return stage;
    }

    private static boolean isTrue(JsonNode inputs, String name) {
        return Boolean.TRUE.equals(optionalBoolean(inputs, name));
    }

    /** Null when left out; "" when sent empty, which clears the field. */
    @Nullable
    private static String sentText(JsonNode inputs, String name) {
        return inputs.has(name) ? Objects.toString(optionalText(inputs, name), "") : null;
    }

    private static Map<String, Object> with(Map<String, Object> inputs, String name, Object about) {
        Map<String, Object> more = new LinkedHashMap<>(inputs);
        more.put(name, about);
        return more;
    }

    private static Map<String, Object> list(String description) {
        return list(description, STRING);
    }

    private static Map<String, Object> list(String description, String type) {
        return McpArgs.arrayProp(description, McpArgs.MAX_LIST, Map.of("type", type));
    }
}
