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

import com.visionmapping.service.report.ReportSection;
import com.visionmapping.dto.request.ChainAssessmentRequest;
import com.visionmapping.dto.request.ModuleCompletionRequest;
import com.visionmapping.dto.request.SavedReportCommentaryRequest;
import com.visionmapping.dto.request.SavedReportRequest;
import com.visionmapping.service.ChainAssessmentService;
import com.visionmapping.service.LearningModuleService;
import com.visionmapping.service.SavedReportService;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V73 phase 4 (FR-73-19 to 22): guided work Claude can run in conversation.
 * The chain assessment, saved reports
 * from draft to final, and the learning modules. The app's own AI is never
 * called here: Claude does that thinking itself.
 */
@Component
@RequiredArgsConstructor
public class McpCatalogGuidedKinds implements McpCatalogContributor {

    static final String LANGUAGE = "en";

    private final ChainAssessmentService chainAssessment;
    private final SavedReportService reports;
    private final LearningModuleService modules;
    private final McpSupport support;
    private final McpReportSharing reportSharing;

    @Override
    public int order() {
        return 40;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(chainKind(), reportKind(), moduleKind());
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
                        + "Finalising cannot be undone. Get a file with export_file; a final one can be shared.")
                .requestType(SavedReportRequest.class)
                .list(query -> reports.list(null, query.includeArchived(), null))
                .get(reports::get)
                .add((parent, request) -> reports.create((SavedReportRequest) request))
                .update((id, request) -> reports.update(id, (SavedReportRequest) request))
                .archive(id -> reports.archive(id, true)).restore(id -> reports.archive(id, false))
                .views(Map.of("rows", id -> reports.rows(id, LANGUAGE),
                        "share_links", reportSharing::links, "coach_share", reportSharing::coach))
                .actions(withSharing(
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
                                (id, in) -> reports.copy(id)),
                        // V149 (FR-149-23).
                        onRecord("set_sections", "Chooses the sections the report's files include; an empty list means all.",
                                Map.of("sections", McpArgs.arrayProp("Section names.", 8, Map.of("type", "string",
                                        "enum", McpArgs.names(ReportSection.values())))),
                                List.of("sections"), "Set them again.", (id, in) -> reports.updateSections(id, sections(in))),
                        onRecord("move_series", "Moves the report to another series, or starts a new one when left out.",
                                Map.of("series_id", prop("integer", "The series id.")), List.of(), "Move it back.",
                                (id, in) -> reports.moveToSeries(id,
                                        in.hasNonNull("series_id") ? McpArgs.requiredLong(in, "series_id") : null))))
                .build();
    }

    static List<ReportSection> sections(JsonNode inputs) {
        List<ReportSection> chosen = new ArrayList<>();
        inputs.path("sections").forEach(name -> {
            try {
                chosen.add(ReportSection.valueOf(name.asString("").strip().toUpperCase(java.util.Locale.ROOT)));
            } catch (IllegalArgumentException unknown) {
                throw new McpToolException("A section must be one of " + McpArgs.names(ReportSection.values()) + ".");
            }
        });
        return chosen;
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

    /** The report's own actions, then the sharing ones. */
    private Map<String, McpCatalogKind.Action> withSharing(McpCatalogKind.Action... own) {
        Map<String, McpCatalogKind.Action> all = new LinkedHashMap<>(actions(own));
        all.putAll(actions(reportSharing.actions()));
        return all;
    }
}
