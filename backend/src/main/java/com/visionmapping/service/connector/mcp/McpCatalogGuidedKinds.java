package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.optionalInt;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalNumber;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredLong;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.NOT_UNDONE;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onKind;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.one;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.text;

import com.visionmapping.dto.request.ChainAssessmentRequest;
import com.visionmapping.dto.request.ModuleCompletionRequest;
import com.visionmapping.dto.request.SavedReportCommentaryRequest;
import com.visionmapping.dto.request.SavedReportRequest;
import com.visionmapping.dto.request.StreamlineRequests;
import com.visionmapping.service.ChainAssessmentService;
import com.visionmapping.service.LearningModuleService;
import com.visionmapping.service.SavedReportService;
import com.visionmapping.service.StreamlineReviewService;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V73 phase 4 (FR-73-19 to 22): guided work Claude can run in conversation.
 * The Streamline review stage by stage, the chain assessment, saved reports
 * from draft to final, and the learning modules. The app's own AI is never
 * called here: Claude does that thinking itself.
 */
@Component
@RequiredArgsConstructor
public class McpCatalogGuidedKinds implements McpCatalogContributor {

    static final String LANGUAGE = "en";

    private final StreamlineReviewService streamline;
    private final ChainAssessmentService chainAssessment;
    private final SavedReportService reports;
    private final LearningModuleService modules;
    private final McpSupport support;

    @Override
    public int order() {
        return 40;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(streamlineKind(), chainKind(), reportKind(), moduleKind());
    }

    private McpCatalogKind streamlineKind() {
        Map<String, Object> item = Map.of("item_id", prop("integer", "The item's id, from get_record."));
        Map<String, Object> update = new LinkedHashMap<>(item);
        update.put("fields", prop("object", "Item fields to set: requirement_owner, requirement_source, why_needed, verdict, keep, "
                + "keep_reason, speed_levers, automation, delegate_partner_id, remind_cadence, remind_day."));
        Map<String, Object> stage = Map.of("stage", prop("integer", "The stage, 1 to 5: question, delete, simplify, speed up, automate."));
        Map<String, Object> notNeeded = new LinkedHashMap<>(stage);
        notNeeded.put("reason", prop("string", "Why the stage is not needed."));
        return McpCatalogKind.builder()
                .name("streamline_review").store("STREAMLINE").label("Streamline review")
                .description("A five-stage review of a goal or step (V27): question every requirement, delete, simplify, speed "
                        + "up, then automate. Go stage by stage with the user and save each answer. Since V82 a review may start "
                        + "with Boil it down (ground: the real goal, beliefs, parts and new answers); read it here, the user changes it "
                        + "in the app.")
                .list(query -> streamline.list())
                .get(streamline::get)
                .actions(actions(
                        onKind("start", "Starts a review of one goal or one step.", Map.of(
                                        "goal", prop("string", "The goal's code, or leave out and give step."),
                                        "step", prop("string", "The step's code.")),
                                List.of(), "Undo with the cancel action.", (id, in) -> start(in)),
                        onRecord("update_item", "Saves the answers for one item.", update, List.of("item_id", "fields"), NOT_UNDONE,
                                (id, in) -> streamline.updateItem(id, requiredLong(in, "item_id"), support.valid(support.merge()
                                        .merge(Map.of(), StreamlineRequests.UpdateItem.class, fields(in.path("fields")))))),
                        onRecord("delete_item", "Stage 2: cuts an item from the plan.", item, List.of("item_id"),
                                "Undo with restore_item.", (id, in) -> streamline.deleteItem(id, requiredLong(in, "item_id"),
                                        new StreamlineRequests.Delete(true))),
                        onRecord("restore_item", "Brings a cut item back.", item, List.of("item_id"), NOT_UNDONE,
                                (id, in) -> streamline.restoreItem(id, requiredLong(in, "item_id"))),
                        onRecord("set_target", "Stage 4: sets the target cycle time in days.",
                                Map.of("target_cycle_days", prop("number", "Days.")), List.of("target_cycle_days"), NOT_UNDONE,
                                (id, in) -> streamline.setTarget(id, support.valid(new StreamlineRequests.Target(
                                        optionalNumber(in, "target_cycle_days"))))),
                        onRecord("complete_stage", "Completes a stage and moves on.", stage, List.of("stage"), NOT_UNDONE,
                                (id, in) -> streamline.completeStage(id, stage(in))),
                        onRecord("not_needed", "Skips a stage with a reason.", notNeeded, List.of("stage", "reason"), NOT_UNDONE,
                                (id, in) -> streamline.notNeeded(id, stage(in),
                                        support.valid(new StreamlineRequests.NotNeeded(text(in, "reason"))))),
                        onRecord("abandon", "Stops the review, keeping what was saved.", Map.of(), List.of(), NOT_UNDONE,
                                (id, in) -> streamline.abandon(id)),
                        onRecord("cancel", "Cancels the review and puts every change back; only before anything is answered, otherwise use abandon.", Map.of(), List.of(), NOT_UNDONE,
                                (id, in) -> streamline.cancel(id))))
                .build();
    }

    private Object start(JsonNode inputs) {
        String goal = optionalText(inputs, "goal");
        String step = optionalText(inputs, "step");
        if ((goal == null) == (step == null)) {
            throw new McpToolException("Give goal or step, not both.");
        }
        return streamline.start(new StreamlineRequests.Start(goal == null ? null : support.resolveGoal(goal).id(),
                step == null ? null : support.resolveStep(step).id()));
    }

    private static int stage(JsonNode inputs) {
        Integer stage = optionalInt(inputs, "stage");
        if (stage == null || stage < 1 || stage > 5) {
            throw new McpToolException("stage must be 1 to 5.");
        }
        return stage;
    }

    private static Map<String, Object> fields(JsonNode fields) {
        Map<String, Object> changes = new LinkedHashMap<>();
        if (fields.isObject()) {
            fields.properties().forEach(entry -> changes.put(McpRecordTools.camel(McpSupport.snake(entry.getKey())), entry.getValue()));
        }
        return changes;
    }

    private McpCatalogKind chainKind() {
        return McpCatalogKind.builder()
                .name("chain_assessment").store("CHAINCHECK").label("six-chain assessment")
                .description("The six-chain assessment (V65): settling, fear, criticism, priorities, persistence and vision, "
                        + "each scored 1 to 10. Each add_record saves a new assessment; the summary shows the latest and the trend.")
                .key(McpCatalogKind.Key.SINGLE)
                .requestType(ChainAssessmentRequest.class)
                .list(query -> one(chainAssessment.summary()))
                .get(id -> chainAssessment.summary())
                .add((parent, request) -> chainAssessment.save((ChainAssessmentRequest) request))
                .build();
    }

    private McpCatalogKind reportKind() {
        return McpCatalogKind.builder()
                .name("saved_report").store("REPORT").label("saved report")
                .description("A saved management report (V51): a draft for a period, the user's commentary, then final. "
                        + "Finalising cannot be undone. Get a file with export_file.")
                .requestType(SavedReportRequest.class)
                .list(query -> reports.list(null, query.includeArchived(), null))
                .get(reports::get)
                .add((parent, request) -> reports.create((SavedReportRequest) request))
                .update((id, request) -> reports.update(id, (SavedReportRequest) request))
                .archive(id -> reports.archive(id, true)).restore(id -> reports.archive(id, false))
                .views(Map.of("rows", id -> reports.rows(id, LANGUAGE)))
                .actions(actions(
                        onRecord("write_commentary", "Saves the commentary: highlights, risks, decisions needed, next focus.", Map.of(
                                        "highlights", prop("string", "What went well."),
                                        "risks", prop("string", "What may go wrong."),
                                        "decisions_needed", prop("string", "Decisions someone must make."),
                                        "nothing_needed", prop("boolean", "true when no decision is needed."),
                                        "next_focus", prop("string", "What comes next.")),
                                List.of(), "Write it again to change it.",
                                (id, in) -> reports.updateCommentary(id, support.valid(new SavedReportCommentaryRequest(
                                        optionalText(in, "highlights"), optionalText(in, "risks"), optionalText(in, "decisions_needed"),
                                        in.path("nothing_needed").asBoolean(false), optionalText(in, "next_focus"), Map.of())))),
                        onRecord("finalize", "Makes the report final. It cannot be changed or undone after this: ask the user first.",
                                Map.of(), List.of(), "Cannot be undone: a final report stays final.",
                                (id, in) -> reports.finalizeReport(id, LANGUAGE)),
                        onRecord("copy", "Makes a new draft from this report.", Map.of(), List.of(), "Archive the copy to take it back.",
                                (id, in) -> reports.copy(id))))
                .build();
    }

    private McpCatalogKind moduleKind() {
        return McpCatalogKind.builder()
                .name("learning_module").store("MODULE").label("learning module")
                .description("The learning modules and the user's progress. id is the module's number.")
                .list(query -> modules.listModules(LANGUAGE))
                .get(number -> modules.getModule(Math.toIntExact(number), LANGUAGE))
                .actions(actions(
                        onRecord("complete", "Completes a module with its exercise rows (each row a map of column to text).",
                                Map.of("rows", McpArgs.arrayProp("Exercise rows.", McpArgs.MAX_LIST, Map.of("type", "object"))),
                                List.of(), NOT_UNDONE, (number, in) -> modules.completeModule(Math.toIntExact(number),
                                        support.valid(new ModuleCompletionRequest(rows(in.path("rows")))), LANGUAGE)),
                        onRecord("complete_action_step", "Marks the module's action step done, with an optional note.",
                                Map.of("note", prop("string", "Optional note.")), List.of(), NOT_UNDONE,
                                (number, in) -> modules.completeActionStep(Math.toIntExact(number), optionalText(in, "note"), LANGUAGE))))
                .build();
    }

    private static List<Map<String, String>> rows(JsonNode array) {
        List<Map<String, String>> rows = new ArrayList<>();
        array.forEach(row -> {
            Map<String, String> values = new LinkedHashMap<>();
            row.properties().forEach(entry -> values.put(entry.getKey(), entry.getValue().asString("")));
            rows.add(values);
        });
        return rows;
    }
}
