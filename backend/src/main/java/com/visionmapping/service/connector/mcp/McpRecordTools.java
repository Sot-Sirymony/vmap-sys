package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalNumber;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredLong;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredText;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpTool.write;

import java.util.ArrayList;
import com.visionmapping.entity.enums.WorkStyleArchetype;
import com.visionmapping.entity.enums.PartnerMotivator;
import com.visionmapping.entity.enums.OfferType;
import com.visionmapping.entity.enums.DreamDecision;
import com.visionmapping.dto.request.CommunicationMessageRequest;
import com.visionmapping.dto.request.HelperRequest;
import com.visionmapping.dto.request.PartnerRequest;
import com.visionmapping.dto.request.ProgressLogRequest;
import com.visionmapping.dto.request.ReviewRequest;
import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.dto.response.HelperResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.dto.response.ProgressLogResponse;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.entity.enums.CommunicationStatus;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.entity.enums.PartnerSupportType;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.entity.enums.Severity;
import com.visionmapping.service.CommunicationMessageService;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.ProgressLogService;
import com.visionmapping.service.ReviewService;
import java.util.stream.Collectors;
import java.util.Set;
import java.util.HashSet;
import java.time.YearMonth;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.service.DreamService;
import com.visionmapping.entity.enums.DreamStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

/**
 * V72.1 phase 3 (FR-72.1-19 to 24): obstacles, helpers, partners, messages,
 * reviews and progress notes. New records are built from the fields sent;
 * edits change only those fields. Obstacle conflict and criticism fields are
 * never read or set here (BR-72-04), and Vision Mapping never sends a message.
 */
@Component
@RequiredArgsConstructor
public class McpRecordTools implements McpToolProvider {

    static final int MAX_HELPERS = 10;
    static final String TEXT = "string";
    /** The written parts of a message, as the app's form has them. */
    static final List<String> MESSAGE_TEXTS = List.of("audience", "purpose", "subject", "hook", "problem", "request", "benefit_to_partner",
            "word_picture", "expected_outcome", "objections_and_answers", "social_proof", "value_comparison", "call_to_action", "their_loss",
            "my_proof", "next_step", "message_body");
    private static final List<String> TEMPLATE_PARTS = List.of("my_proof", "next_step");
    /** The review's ten diligence questions, each true or false; the app takes all ten or none. */
    static final List<String> DILIGENCE = List.of("clear_vision", "worked_plan", "used_leverage", "priority_first", "smarter_route", "rightly_planned",
            "rightly_performed", "expeditious", "efficient", "quality_outcome");
    static final String ID = "integer";

    private final McpSupport support;
    private final HelperService helpers;
    private final PartnerService partners;
    private final CommunicationMessageService messages;
    private final ReviewService reviews;
    private final DreamService dreams;
    private final ProgressLogService progressLogs;

    @Override
    public int order() {
        return 30;
    }

    @Override
    public List<McpTool> tools() {
        return List.of(
                write("update_obstacle", "Update an obstacle",
                        "Changes an obstacle's title, description, type, severity, letter rank, root cause, other ways around it, solution or status. Only the fields sent change. "
                                + "Get the obstacle id from list_blocked. Ask the user before calling.",
                        schema(Map.of("obstacle_id", prop(ID, "The obstacle's id.")
                                , "title", prop(TEXT, "New title.")
                                , "description", prop(TEXT, "New details; \"\" clears them.")
                                , "type", enumProp("What is missing.", names(ObstacleType.values()))
                                , "severity", enumProp("How serious.", names(Severity.values()))
                                , "letter_rank", McpArgs.rankProp()
                                , "root_cause", prop(TEXT, "Why it happens; \"\" clears it.")
                                , "creative_alternatives", prop(TEXT, "Other ways around it; \"\" clears them.")
                                , "solution", prop(TEXT, "How to remove it; \"\" clears it.")
                                , "status", enumProp("New status.", names(ObstacleStatus.values()))), List.of("obstacle_id")),
                        this::updateObstacle),
                write("add_helper", "Add a helper",
                        "Adds a helper: a person, organization, book, course, tool or other resource that can remove a kind of "
                                + "obstacle. Optionally links it to an obstacle at once. Ask the user before calling.",
                        schema(Map.of("name", prop(TEXT, "The helper's name or title.")
                                , "category", enumProp("The kind of obstacle it helps with.", names(ObstacleType.values()))
                                , "kind", enumProp("What it is.", names(HelperKind.values()))
                                , "details", prop(TEXT, "Optional details.")
                                , "link_url", prop(TEXT, "Optional web link, http:// or https://.")
                                , "partner", prop(TEXT, "Optional partner code (P-001) or id, for a person or organization.")
                                , "obstacle_id", prop(ID, "Optional obstacle id to link it to.")), List.of("name", "category", "kind")),
                        this::addHelper),
                write("update_helper", "Update a helper",
                        "Changes a helper's name, category, kind, details, link or partner. Only the fields sent change. Ask the user before calling.",
                        schema(Map.of("helper", prop(TEXT, "Helper code (H-001) or id.")
                                , "name", prop(TEXT, "New name.")
                                , "category", enumProp("The kind of obstacle it helps with.", names(ObstacleType.values()))
                                , "kind", enumProp("What it is.", names(HelperKind.values()))
                                , "details", prop(TEXT, "New details; \"\" clears them.")
                                , "link_url", prop(TEXT, "New web link; \"\" clears it.")
                                , "partner", prop(TEXT, "Partner code or id; \"\" removes the partner.")), List.of("helper")),
                        this::updateHelper),
                write("link_helper", "Link or unlink a helper",
                        "Links a helper to an obstacle with a help status and note (at most 10 helpers per obstacle), changes that "
                                + "link, or removes it with unlink: true. Ask the user before calling.",
                        schema(Map.of("obstacle_id", prop(ID, "The obstacle's id.")
                                , "helper", prop(TEXT, "Helper code (H-001) or id.")
                                , "help_status", enumProp("Default TO_ASK.", names(HelpStatus.values()))
                                , "note", prop(TEXT, "Optional note on the help.")
                                , "unlink", prop("boolean", "true removes the helper from the obstacle.")), List.of("obstacle_id", "helper")),
                        this::linkHelper),
                write("add_partner", "Add a partner",
                        "Adds a partner: a mentor, expert, advisor, colleague or other person who can support the plan. Ask the user before calling.",
                        schema(partnerFields(true), List.of("name", "support_type")),
                        this::addPartner),
                write("update_partner", "Update a partner",
                        "Changes a partner's role, organization, contact details, support type, offer, motivator, work style, related item, "
                                + "status or notes. "
                                + "Only the fields sent change. Ask the user before calling.",
                        schema(partnerFields(false), List.of("partner")),
                        this::updatePartner),
                write("draft_message", "Draft a message to a partner",
                        "Saves a draft message to ask a partner for help: audience, purpose, hook, problem, request, benefit, expected "
                                + "outcome and the full text, or a pitch or request template (V74). Answers email_ready for the user's "
                                + "email app. Vision Mapping never sends it; the user sends it themselves. Ask the user before calling.",
                        schema(messageFields(true), List.of("subject")),
                        this::draftMessage),
                write("update_message", "Update a message",
                        "Changes a saved message's fields, follow-up date or status. Only the fields sent change. Ask the user before calling.",
                        schema(messageFields(false), List.of("message_id")),
                        this::updateMessage),
                write("mark_message_sent", "Mark a message as sent",
                        "Records that the user sent a message themselves, with an optional follow-up date. Ask the user before calling.",
                        schema(Map.of("message_id", prop(ID, "The message's id."),
                                "follow_up_date", prop(TEXT, "Optional YYYY-MM-DD to follow up.")), List.of("message_id")),
                        this::markMessageSent),
                write("add_review", "Add a review",
                        "Saves a daily, weekly, monthly or quarterly review: summary, completed, delayed and blocked work, lessons and "
                                + "next actions. Ask the user before calling.",
                        schema(reviewFields(true), List.of("review_type")),
                        this::addReview),
                write("update_review", "Update a review",
                        "Changes a saved review's fields. Only the fields sent change. One dream decision, top item or text line "
                                + "is changed with set_dream_decisions, remove_dream_decisions, add_top_items, remove_top_items, add_lines "
                                + "and remove_lines. Ask the user before calling.",
                        schema(reviewFields(false), List.of("review_id")),
                        this::updateReview),
                write("add_progress_note", "Add a progress note",
                        "Logs progress on a task: its new percentage and a note. The task's progress follows. Ask the user before calling.",
                        schema(Map.of("task", prop(TEXT, "Task code such as T-004, or its id."),
                                "progress", prop("number", "New progress, 0 to 100."),
                                "note", prop(TEXT, "What moved forward.")), List.of("task", "progress")),
                        this::addProgressNote));
    }

    private static Map<String, Object> partnerFields(boolean adding) {
        Map<String, Object> fields = new LinkedHashMap<>();
        if (!adding) {
            fields.put("partner", prop(TEXT, "Partner code (P-001) or id."));
        }
        fields.put("name", prop(TEXT, "The partner's name."));
        fields.put("role", prop(TEXT, "Their role."));
        fields.put("organization", prop(TEXT, "Where they work."));
        fields.put("email", prop(TEXT, "Email address."));
        fields.put("phone", prop(TEXT, "Phone number."));
        fields.put("strength", prop(TEXT, "What they are strong at."));
        fields.put("support_type", enumProp("How they can help.", names(PartnerSupportType.values())));
        fields.put("status", enumProp(adding ? "Default TO_CONTACT." : "New status.", names(PartnerStatus.values())));
        fields.put("notes", prop(TEXT, "Notes."));
        fields.put("related", prop(TEXT, "Code of the vision area, dream, goal, step or task they help with."));
        // V74 (FR-74-42): the super-achiever partner tracker's give and get.
        fields.put("brings", prop(TEXT, "What they bring to the user's dream; \"\" clears it."));
        fields.put("offer_type", McpArgs.clearableEnum("What moves them to help: the offer that fits them; \"\" clears it.", names(OfferType.values())));
        fields.put("primary_motivator", McpArgs.clearableEnum("Their main motivator, as the user sees it; \"\" clears it.", names(PartnerMotivator.values())));
        fields.put("work_style_type", McpArgs.clearableEnum("Their work style, as the user sees it; \"\" clears it.", names(WorkStyleArchetype.values())));
        fields.put("i_offer", prop(TEXT, "What the user offers them in return; \"\" clears it."));
        return fields;
    }

    private static Map<String, Object> messageFields(boolean adding) {
        Map<String, Object> fields = new LinkedHashMap<>();
        if (!adding) {
            fields.put("message_id", prop(ID, "The message's id."));
            fields.put("status", enumProp("New status.", names(CommunicationStatus.values())));
        }
        fields.put("partner", prop(TEXT, "Partner code (P-001) or id."));
        fields.put("related", prop(TEXT, "Code of the dream, goal or task it is about."));
        for (String field : MESSAGE_TEXTS) {
            fields.put(field, prop(TEXT, field.replace('_', ' ') + "."));
        }
        fields.put("follow_up_date", prop(TEXT, "YYYY-MM-DD to follow up."));
        fields.put("no_follow_up", prop("boolean", "true when no follow-up is needed."));
        fields.put("obstacle_id", prop(ID, "The obstacle it is about."));
        fields.put("helper", prop(TEXT, "The helper it is for: code (H-001) or id."));
        if (!adding) {
            fields.put("result", prop(TEXT, "What came of it; \"\" clears it."));
        }
        if (adding) {
            // V74 (FR-74-44): the super-achiever pitch and the dream conversion request, mapped onto the message's parts.
            fields.put("template", enumProp("standard (default), pitch or request.", List.of("standard", "pitch", "request")));
            for (String field : List.of("who", "what_i_want", "their_gain", "their_risk_of_loss", "my_ask",
                    "what_i_ask", "their_benefit")) {
                fields.put(field, prop(TEXT, "For a pitch or request: " + field.replace('_', ' ') + "."));
            }
        }
        return fields;
    }

    /** FR-74-44: a pitch or request's parts as the stored message fields, so the app shows it as usual. */
    static void applyTemplate(JsonNode args, Map<String, Object> fields) {
        String template = Objects.requireNonNullElse(optionalText(args, "template"), "standard").toLowerCase(java.util.Locale.ROOT);
        if ("standard".equals(template)) {
            return;
        }
        boolean pitch = "pitch".equals(template);
        if (!pitch && !"request".equals(template)) {
            throw new McpToolException("template must be standard, pitch or request.");
        }
        fill(fields, "audience", optionalText(args, "who"));
        fill(fields, "purpose", optionalText(args, pitch ? "what_i_want" : "what_i_ask"));
        fill(fields, "benefitToPartner", optionalText(args, pitch ? "their_gain" : "their_benefit"));
        fill(fields, "hook", optionalText(args, "my_proof"));
        fill(fields, "request", optionalText(args, pitch ? "my_ask" : "next_step"));
        if (pitch) {
            fill(fields, "problem", optionalText(args, "their_risk_of_loss"));
        }
        if (fields.get("messageBody") == null) {
            StringBuilder body = new StringBuilder();
            line(body, "", (String) fields.get("hook"));
            line(body, pitch ? "What I want: " : "What I ask: ", (String) fields.get("purpose"));
            line(body, pitch ? "What you gain: " : "How it helps you: ", (String) fields.get("benefitToPartner"));
            if (pitch) {
                line(body, "What is at stake if we wait: ", (String) fields.get("problem"));
            }
            line(body, pitch ? "My ask: " : "Next step: ", (String) fields.get("request"));
            if (!body.isEmpty()) {
                fields.put("messageBody", body.toString().strip());
            }
        }
    }

    private static void fill(Map<String, Object> fields, String field, @Nullable String value) {
        if (value != null && fields.get(field) == null) {
            fields.put(field, value);
        }
    }

    private static void line(StringBuilder body, String label, @Nullable String value) {
        if (value != null && !value.isBlank()) {
            body.append(label).append(value.strip()).append("\n\n");
        }
    }


    private static Map<String, Object> reviewFields(boolean adding) {
        Map<String, Object> fields = new LinkedHashMap<>();
        if (!adding) {
            fields.put("review_id", prop(ID, "The review's id."));
        }
        fields.put("review_type", enumProp("Which review.", names(ReviewType.values())));
        fields.put("review_date", prop(TEXT, "YYYY-MM-DD. Default today."));
        fields.put("related", prop(TEXT, "Optional vision area or dream code it covers."));
        for (String field : List.of("summary", "completed_tasks", "delayed_tasks", "blocked_tasks", "lessons_learned", "next_actions")) {
            fields.put(field, prop(TEXT, field.replace('_', ' ') + "."));
        }
        // V147 (FR-147-13).
        fields.put("letter_rank", McpArgs.rankProp());
        fields.put("week_start", prop(TEXT, "For a weekly review: the Monday of the week, YYYY-MM-DD."));
        fields.put("next_week_focus", prop(TEXT, "The focus for next week; \"\" clears it."));
        fields.put("draft", prop("boolean", "true keeps a weekly or monthly review unfinished; false finishes it."));
        fields.put("top_verse_id", prop(ID, "The verse of the week: its id from list_records kind verse; 0 clears it."));
        fields.put("top_items", list("The next period's top three: step or task codes, at most 3; an empty list clears them.",
                Map.of("type", TEXT)));
        fields.put("dream_decisions", list("For a monthly review: what the user decided for each dream; an empty list clears them.",
                schema(Map.of("dream", prop(TEXT, "Dream code (D-001) or id."),
                        "decision", enumProp("Keep it, revise it or pause it.", names(DreamDecision.values())),
                        "note", prop(TEXT, "Optional note.")), List.of("dream", "decision"))));
        Map<String, Object> answers = new LinkedHashMap<>();
        DILIGENCE.forEach(question -> answers.put(question, prop("boolean", question.replace('_', ' ') + ": true or false.")));
        fields.put("diligence", Map.of("type", "object", "properties", answers, "additionalProperties", false,
                "description", "The ten diligence answers: give all ten, or leave them out."));
        fields.put("diligence_note", prop(TEXT, "A note on the diligence answers; \"\" clears it."));
        if (!adding) {
            // V151 (FR-151-08 to 11): one detail at a time, so nothing else has to be sent again.
            fields.put("set_dream_decisions", list("Add or change the decision of only these dreams.",
                    schema(Map.of("dream", prop(TEXT, "Dream code (D-001) or id."),
                            "decision", enumProp("Needed for a dream with no decision yet.", names(DreamDecision.values())),
                            "note", prop(TEXT, "Left out keeps the note; \"\" clears it.")), List.of("dream"))));
            fields.put("remove_dream_decisions", list("Dream codes whose decision is taken away.", Map.of("type", TEXT)));
            fields.put("add_top_items", list("Step or task codes to add to the top three.", Map.of("type", TEXT)));
            fields.put("remove_top_items", list("Step or task codes to take off the top three.", Map.of("type", TEXT)));
            fields.put("add_lines", lines("Lines to add to these texts."));
            fields.put("remove_lines", lines("Lines to take out of these texts, written as they are saved."));
        }
        return fields;
    }

    private static final List<String> TEXT_FIELDS = List.of("summary", "completed_tasks", "delayed_tasks", "blocked_tasks",
            "lessons_learned", "next_actions");

    private static Map<String, Object> lines(String description) {
        Map<String, Object> properties = new LinkedHashMap<>();
        TEXT_FIELDS.forEach(field -> properties.put(field, list(field.replace('_', ' ') + ", one line each.", Map.of("type", TEXT))));
        return Map.of("type", "object", "properties", properties, "additionalProperties", false, "description", description);
    }

    /** A list that may also be empty, which clears it. */
    private static Map<String, Object> list(String description, Map<String, Object> items) {
        return Map.of("type", "array", "description", description, "items", items);
    }

    // ---------------------------------------------------------------- obstacles

    private Object updateObstacle(JsonNode args) {
        Object obstacle = support.records().get(McpKind.OBSTACLE, requiredLong(args, "obstacle_id"));
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "title", "title", a -> optionalText(a, "title"));
        McpSupport.put(changes, args, "description", "description", a -> optionalText(a, "description"));
        McpSupport.put(changes, args, "type", "obstacleType", a -> optionalEnum(a, "type", ObstacleType.class));
        McpSupport.put(changes, args, "severity", "severity", a -> optionalEnum(a, "severity", Severity.class));
        McpSupport.put(changes, args, "letter_rank", "letterRank", a -> McpArgs.letterRank(a, "letter_rank"));
        McpSupport.put(changes, args, "root_cause", "rootCause", a -> optionalText(a, "root_cause"));
        McpSupport.put(changes, args, "creative_alternatives", "creativeAlternatives", a -> optionalText(a, "creative_alternatives"));
        McpSupport.put(changes, args, "solution", "solution", a -> optionalText(a, "solution"));
        McpSupport.put(changes, args, "status", "status", a -> optionalEnum(a, "status", ObstacleStatus.class));
        return support.editAnswer(McpKind.OBSTACLE, support.edit("update_obstacle", McpKind.OBSTACLE, obstacle, changes, null));
    }

    private Object linkHelper(JsonNode args) {
        ObstacleResponse obstacle = (ObstacleResponse) support.records().get(McpKind.OBSTACLE, requiredLong(args, "obstacle_id"));
        Long helperId = support.records().id(support.records().find(McpKind.HELPER, requiredText(args, "helper")));
        boolean unlink = Boolean.TRUE.equals(McpArgs.optionalBoolean(args, "unlink"));
        ArrayNode links = JsonNodeFactory.instance.arrayNode();
        boolean found = false;
        for (JsonNode link : support.merge().tree(obstacle.helpers())) {
            if (link.path("helperId").asLong(0) == helperId) {
                found = true;
                if (!unlink) {
                    links.add(link(helperId, args, link));
                }
            } else {
                links.add(link);
            }
        }
        if (unlink && !found) {
            throw new McpToolException("That helper is not linked to this obstacle.");
        }
        if (!unlink && !found) {
            if (links.size() >= MAX_HELPERS) {
                throw new McpToolException("An obstacle can have at most " + MAX_HELPERS + " helpers.");
            }
            links.add(link(helperId, args, null));
        }
        McpSupport.Edit edit = support.edit("link_helper", McpKind.OBSTACLE, obstacle, Map.of("helpers", links), null);
        Map<String, Object> answer = support.editAnswer(McpKind.OBSTACLE, edit);
        answer.put("helpers", ((ObstacleResponse) edit.after()).helpers().stream().map(support::helperLinkSummary).toList());
        return answer;
    }

    private static ObjectNode link(Long helperId, JsonNode args, @Nullable JsonNode existing) {
        ObjectNode link = JsonNodeFactory.instance.objectNode();
        link.put("helperId", helperId);
        HelpStatus status = optionalEnum(args, "help_status", HelpStatus.class);
        String fallback = existing == null ? HelpStatus.TO_ASK.name() : existing.path("helpStatus").asString(HelpStatus.TO_ASK.name());
        link.put("helpStatus", status == null ? fallback : status.name());
        if (args.has("note")) {
            link.put("note", optionalText(args, "note"));
        } else if (existing != null && existing.hasNonNull("note")) {
            link.put("note", existing.get("note").asString(""));
        }
        return link;
    }

    // ------------------------------------------------------------------ helpers

    private Object addHelper(JsonNode args) {
        Map<String, Object> fields = new LinkedHashMap<>();
        fields.put("name", requiredText(args, "name"));
        fields.put("category", optionalEnum(args, "category", ObstacleType.class));
        fields.put("kind", optionalEnum(args, "kind", HelperKind.class));
        fields.put("details", optionalText(args, "details"));
        fields.put("linkUrl", optionalText(args, "link_url"));
        fields.put("partnerId", partnerId(args));
        HelperRequest request = support.valid(support.merge().merge(Map.of(), HelperRequest.class, fields));
        HelperResponse helper = helpers.createHelper(request);
        support.recordAdded("add_helper", McpKind.HELPER, helper);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("added", support.summary(McpKind.HELPER, helper));
        if (args.hasNonNull("obstacle_id")) {
            answer.put("linked", linkHelper(JsonNodeFactory.instance.objectNode()
                    .put("obstacle_id", requiredLong(args, "obstacle_id"))
                    .put("helper", String.valueOf(helper.id()))));
        }
        return answer;
    }

    private Object updateHelper(JsonNode args) {
        Object helper = support.records().find(McpKind.HELPER, requiredText(args, "helper"));
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "name", "name", a -> optionalText(a, "name"));
        McpSupport.put(changes, args, "category", "category", a -> optionalEnum(a, "category", ObstacleType.class));
        McpSupport.put(changes, args, "kind", "kind", a -> optionalEnum(a, "kind", HelperKind.class));
        McpSupport.put(changes, args, "details", "details", a -> optionalText(a, "details"));
        McpSupport.put(changes, args, "link_url", "linkUrl", a -> optionalText(a, "link_url"));
        McpSupport.put(changes, args, "partner", "partnerId", this::partnerId);
        return support.editAnswer(McpKind.HELPER, support.edit("update_helper", McpKind.HELPER, helper, changes, null));
    }

    @Nullable
    private Long partnerId(JsonNode args) {
        String ref = optionalText(args, "partner");
        return ref == null ? null : support.records().id(support.records().find(McpKind.PARTNER, ref));
    }

    // ----------------------------------------------------------------- partners

    private Object addPartner(JsonNode args) {
        Map<String, Object> fields = partnerChanges(args);
        fields.putIfAbsent("status", PartnerStatus.TO_CONTACT);
        PartnerRequest request = support.valid(support.merge().merge(Map.of(), PartnerRequest.class, fields));
        PartnerResponse partner = partners.createPartner(request);
        support.recordAdded("add_partner", McpKind.PARTNER, partner);
        return Map.of("added", support.summary(McpKind.PARTNER, partner));
    }

    private Object updatePartner(JsonNode args) {
        Object partner = support.records().find(McpKind.PARTNER, requiredText(args, "partner"));
        return support.editAnswer(McpKind.PARTNER,
                support.edit("update_partner", McpKind.PARTNER, partner, partnerChanges(args), null));
    }

    private Map<String, Object> partnerChanges(JsonNode args) {
        Map<String, Object> changes = new LinkedHashMap<>();
        for (String field : List.of("name", "role", "organization", "email", "phone", "strength", "notes")) {
            McpSupport.put(changes, args, field, field, a -> optionalText(a, field));
        }
        McpSupport.put(changes, args, "brings", "brings", a -> Objects.toString(optionalText(a, "brings"), ""));
        McpSupport.put(changes, args, "i_offer", "iOffer", a -> Objects.toString(optionalText(a, "i_offer"), ""));
        McpSupport.put(changes, args, "support_type", "supportType", a -> optionalEnum(a, "support_type", PartnerSupportType.class));
        McpSupport.put(changes, args, "offer_type", "offerType", a -> optionalEnum(a, "offer_type", OfferType.class));
        McpSupport.put(changes, args, "primary_motivator", "primaryMotivator", a -> optionalEnum(a, "primary_motivator", PartnerMotivator.class));
        McpSupport.put(changes, args, "work_style_type", "workStyleType", a -> optionalEnum(a, "work_style_type", WorkStyleArchetype.class));
        McpSupport.put(changes, args, "status", "status", a -> optionalEnum(a, "status", PartnerStatus.class));
        if (args.has("related")) {
            related(changes, optionalText(args, "related"),
                    Map.of(McpKind.AREA, "relatedVisionAreaId", McpKind.DREAM, "relatedDreamId", McpKind.GOAL, "relatedGoalId",
                            McpKind.STEP, "relatedStepId", McpKind.TASK, "relatedTaskId"));
        }
        return changes;
    }

    /** Sets the one related-item field a code names, and clears the others it could have named. */
    private void related(Map<String, Object> changes, @Nullable String code, Map<McpKind, String> fieldByKind) {
        fieldByKind.values().forEach(field -> changes.put(field, null));
        if (code == null) {
            return;
        }
        McpRecords.Found found = support.records().findByCode(code);
        String field = fieldByKind.get(found.kind());
        if (field == null) {
            throw new McpToolException(code + " cannot be linked here. Give one of: "
                    + String.join(", ", fieldByKind.keySet().stream().map(McpKind::label).toList()) + ".");
        }
        changes.put(field, support.records().id(found.record()));
    }

    // ----------------------------------------------------------------- messages

    private Object draftMessage(JsonNode args) {
        Map<String, Object> fields = messageChanges(args);
        applyTemplate(args, fields);
        fields.put("status", CommunicationStatus.DRAFT);
        CommunicationMessageRequest request = support.valid(support.merge().merge(Map.of(), CommunicationMessageRequest.class, fields));
        CommunicationMessageResponse message = messages.createCommunicationMessage(request);
        support.recordAdded("draft_message", McpKind.MESSAGE, message);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("added", support.summary(McpKind.MESSAGE, message));
        answer.put("note", "Saved as a draft. The user sends it themselves, then you can call mark_message_sent.");
        answer.put("email_ready", support.emailReady(message));
        return answer;
    }

    private Object updateMessage(JsonNode args) {
        Object message = support.records().get(McpKind.MESSAGE, requiredLong(args, "message_id"));
        Map<String, Object> changes = messageChanges(args);
        McpSupport.put(changes, args, "status", "status", a -> optionalEnum(a, "status", CommunicationStatus.class));
        return support.editAnswer(McpKind.MESSAGE, support.edit("update_message", McpKind.MESSAGE, message, changes, null));
    }

    private Object markMessageSent(JsonNode args) {
        Object message = support.records().get(McpKind.MESSAGE, requiredLong(args, "message_id"));
        Map<String, Object> changes = new LinkedHashMap<>();
        changes.put("status", CommunicationStatus.SENT);
        McpSupport.put(changes, args, "follow_up_date", "followUpDate", a -> optionalDate(a, "follow_up_date"));
        return support.editAnswer(McpKind.MESSAGE, support.edit("mark_message_sent", McpKind.MESSAGE, message, changes, null));
    }

    private Map<String, Object> messageChanges(JsonNode args) {
        Map<String, Object> changes = new LinkedHashMap<>();
        String template = optionalText(args, "template");
        boolean standard = template == null || "standard".equalsIgnoreCase(template);
        for (String field : MESSAGE_TEXTS) {
            // A pitch or request puts these two into the message's own parts (V74, FR-74-44).
            if (standard || !TEMPLATE_PARTS.contains(field)) {
                McpSupport.put(changes, args, field, camel(field), a -> optionalText(a, field));
            }
        }
        McpSupport.put(changes, args, "result", "result", a -> optionalText(a, "result"));
        McpSupport.put(changes, args, "no_follow_up", "noFollowUp", a -> Boolean.TRUE.equals(McpArgs.optionalBoolean(a, "no_follow_up")));
        McpSupport.put(changes, args, "obstacle_id", "relatedObstacleId", a -> optionalText(a, "obstacle_id") == null ? null
                : requiredLong(a, "obstacle_id"));
        McpSupport.put(changes, args, "helper", "relatedHelperId", a -> optionalText(a, "helper") == null ? null
                : support.records().id(support.records().find(McpKind.HELPER, requiredText(a, "helper"))));
        McpSupport.put(changes, args, "follow_up_date", "followUpDate", a -> optionalDate(a, "follow_up_date"));
        McpSupport.put(changes, args, "partner", "partnerId", this::partnerId);
        if (args.has("related")) {
            related(changes, optionalText(args, "related"),
                    Map.of(McpKind.DREAM, "relatedDreamId", McpKind.GOAL, "relatedGoalId", McpKind.TASK, "relatedTaskId"));
        }
        return changes;
    }

    // ------------------------------------------------------------------ reviews

    private Object addReview(JsonNode args) {
        Map<String, Object> fields = reviewChanges(args);
        fields.putIfAbsent("reviewDate", support.today().atStartOfDay());
        ReviewRequest request = support.valid(support.merge().merge(Map.of(), ReviewRequest.class, fields));
        Set<Long> paused = pausedDreams();
        ReviewResponse review = reviews.createReview(request);
        support.recordAdded("add_review", McpKind.REVIEW, review);
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("added", support.summary(McpKind.REVIEW, review));
        notePaused(answer, review, paused);
        noteOtherReview(answer, review);
        return answer;
    }

    private Object updateReview(JsonNode args) {
        ReviewResponse review = (ReviewResponse) support.records().get(McpKind.REVIEW, requiredLong(args, "review_id"));
        Map<String, Object> changes = reviewChanges(args);
        changeDreamDecisions(changes, args, review);
        changeTopItems(changes, args, review);
        changeLines(changes, args, review);
        Set<Long> paused = pausedDreams();
        McpSupport.Edit edit = support.edit("update_review", McpKind.REVIEW, review, changes, null);
        Map<String, Object> answer = support.editAnswer(McpKind.REVIEW, edit);
        notePaused(answer, (ReviewResponse) edit.after(), paused);
        return answer;
    }

    private Set<Long> pausedDreams() {
        return dreams.listDreams(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(dream -> dream.status() == DreamStatus.PAUSED)
                .map(DreamResponse::id)
                .collect(Collectors.toSet());
    }

    /** V151 (FR-151-13): finishing a Pause decision acts on the dream, which undo does not take back. */
    private static void notePaused(Map<String, Object> answer, ReviewResponse after, Set<Long> pausedBefore) {
        List<String> now = after.dreamDecisions().stream()
                .filter(decision -> DreamStatus.PAUSED.name().equals(decision.dreamStatus()) && !pausedBefore.contains(decision.dreamId()))
                .map(ReviewResponse.ReviewDreamDecisionResponse::dreamCode)
                .toList();
        if (!now.isEmpty()) {
            answer.put("paused_dreams", now);
            answer.put("paused_note", "These dreams are now Paused. undo_change does not make them active again: use update_dream "
                    + "with status ACTIVE.");
        }
    }

    /** V151 (FR-151-14): the app allows a second monthly review, so Claude is only told about the first. */
    private void noteOtherReview(Map<String, Object> answer, ReviewResponse added) {
        if (added.reviewType() != ReviewType.MONTHLY) {
            return;
        }
        reviews.listReviews(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(other -> other.reviewType() == ReviewType.MONTHLY && !other.id().equals(added.id())
                        && YearMonth.from(other.reviewDate()).equals(YearMonth.from(added.reviewDate())))
                .findFirst()
                .ifPresent(other -> answer.put("note", "This month already had a monthly review, review_id " + other.id()
                        + ". To change that one, use update_review."));
    }

    private void changeDreamDecisions(Map<String, Object> changes, JsonNode args, ReviewResponse review) {
        JsonNode set = args.path("set_dream_decisions");
        JsonNode remove = args.path("remove_dream_decisions");
        if (set.isEmpty() && remove.isEmpty()) {
            return;
        }
        notBoth(args, "dream_decisions", "set_dream_decisions or remove_dream_decisions");
        Map<Long, Map<String, Object>> decisions = new LinkedHashMap<>();
        review.dreamDecisions().forEach(current -> {
            Map<String, Object> decision = new LinkedHashMap<>();
            decision.put("dreamId", current.dreamId());
            decision.put("decision", current.decision());
            decision.put("note", current.note());
            decisions.put(current.dreamId(), decision);
        });
        Set<Long> touched = new HashSet<>();
        for (JsonNode code : remove) {
            Long dreamId = support.resolveDream(code.asString("")).id();
            if (decisions.remove(dreamId) == null) {
                throw new McpToolException("This review has no decision on " + code.asString("") + ".");
            }
            touched.add(dreamId);
        }
        for (JsonNode row : set) {
            String code = requiredText(row, "dream");
            Long dreamId = support.resolveDream(code).id();
            if (!touched.add(dreamId)) {
                throw new McpToolException("Name " + code + " only once.");
            }
            Map<String, Object> decision = decisions.computeIfAbsent(dreamId, id -> new LinkedHashMap<>(Map.of("dreamId", id)));
            DreamDecision chosen = optionalEnum(row, "decision", DreamDecision.class);
            if (chosen != null) {
                decision.put("decision", chosen);
            } else if (!decision.containsKey("decision")) {
                throw new McpToolException("Give a decision for " + code + ".");
            }
            if (row.has("note")) {
                decision.put("note", optionalText(row, "note"));
            }
        }
        changes.put("dreamDecisions", List.copyOf(decisions.values()));
    }

    private void changeTopItems(Map<String, Object> changes, JsonNode args, ReviewResponse review) {
        JsonNode add = args.path("add_top_items");
        JsonNode remove = args.path("remove_top_items");
        if (add.isEmpty() && remove.isEmpty()) {
            return;
        }
        notBoth(args, "top_items", "add_top_items or remove_top_items");
        List<Map<String, Object>> items = new ArrayList<>();
        review.topItems().forEach(item -> items.add(Map.of("kind", item.kind(), "id", item.id())));
        for (Map<String, Object> item : topItems(remove)) {
            if (!items.removeIf(current -> sameItem(current, item))) {
                throw new McpToolException("One of remove_top_items is not in this review's top three.");
            }
        }
        for (Map<String, Object> item : topItems(add)) {
            if (items.stream().noneMatch(current -> sameItem(current, item))) {
                items.add(item);
            }
        }
        changes.put("topItems", items);
    }

    private static boolean sameItem(Map<String, Object> one, Map<String, Object> other) {
        return String.valueOf(one.get("kind")).equals(String.valueOf(other.get("kind")))
                && String.valueOf(one.get("id")).equals(String.valueOf(other.get("id")));
    }

    private void changeLines(Map<String, Object> changes, JsonNode args, ReviewResponse review) {
        JsonNode add = args.path("add_lines");
        JsonNode remove = args.path("remove_lines");
        for (String field : TEXT_FIELDS) {
            if (add.path(field).isEmpty() && remove.path(field).isEmpty()) {
                continue;
            }
            notBoth(args, field, "add_lines or remove_lines for it");
            String saved = support.merge().value(review, camel(field)).asString("");
            List<String> lines = new ArrayList<>(saved.isBlank() ? List.of() : saved.lines().toList());
            for (JsonNode line : remove.path(field)) {
                String text = line.asString("").strip();
                if (!lines.removeIf(current -> current.strip().equals(text))) {
                    throw new McpToolException(field + " has no line \"" + text + "\".");
                }
            }
            for (JsonNode line : add.path(field)) {
                String text = line.asString("").strip();
                if (!text.isEmpty() && lines.stream().noneMatch(current -> current.strip().equals(text))) {
                    lines.add(text);
                }
            }
            changes.put(camel(field), String.join("\n", lines));
        }
    }

    private static void notBoth(JsonNode args, String whole, String part) {
        if (args.has(whole)) {
            throw new McpToolException("Give " + whole + " to replace it, or " + part + " to change it, not both.");
        }
    }

    private Map<String, Object> reviewChanges(JsonNode args) {
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "review_type", "reviewType", a -> optionalEnum(a, "review_type", ReviewType.class));
        LocalDate date = optionalDate(args, "review_date");
        if (date != null) {
            changes.put("reviewDate", date.atStartOfDay());
        }
        for (String field : List.of("summary", "completed_tasks", "delayed_tasks", "blocked_tasks", "lessons_learned", "next_actions",
                "next_week_focus", "diligence_note")) {
            McpSupport.put(changes, args, field, camel(field), a -> optionalText(a, field));
        }
        McpSupport.put(changes, args, "letter_rank", "letterRank", a -> McpArgs.letterRank(a, "letter_rank"));
        McpSupport.put(changes, args, "draft", "draft", a -> Boolean.TRUE.equals(McpArgs.optionalBoolean(a, "draft")));
        McpSupport.put(changes, args, "top_verse_id", "topVerseId", a -> optionalText(a, "top_verse_id") == null ? null
                : requiredLong(a, "top_verse_id"));
        if (optionalDate(args, "week_start") != null) {
            changes.put("weekStart", optionalDate(args, "week_start"));
        }
        if (args.path("top_items").isArray()) {
            changes.put("topItems", topItems(args.get("top_items")));
        }
        if (args.path("dream_decisions").isArray()) {
            changes.put("dreamDecisions", dreamDecisions(args.get("dream_decisions")));
        }
        for (String question : DILIGENCE) {
            if (args.path("diligence").has(question)) {
                changes.put(camel("diligence_" + question), McpArgs.optionalBoolean(args.get("diligence"), question));
            }
        }
        if (args.has("related")) {
            related(changes, optionalText(args, "related"),
                    Map.of(McpKind.AREA, "relatedVisionAreaId", McpKind.DREAM, "relatedDreamId"));
        }
        return changes;
    }

    private List<Map<String, Object>> topItems(JsonNode codes) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (JsonNode code : codes) {
            McpRecords.Found found = support.records().findByCode(code.asString(""));
            if (found.kind() != McpKind.STEP && found.kind() != McpKind.TASK) {
                throw new McpToolException("top_items takes step (S-) and task (T-) codes.");
            }
            items.add(Map.of("kind", found.kind().name(), "id", support.records().id(found.record())));
        }
        return items;
    }

    private List<Map<String, Object>> dreamDecisions(JsonNode rows) {
        List<Map<String, Object>> decisions = new ArrayList<>();
        for (JsonNode row : rows) {
            Map<String, Object> decision = new LinkedHashMap<>();
            decision.put("dreamId", support.resolveDream(requiredText(row, "dream")).id());
            decision.put("decision", optionalEnum(row, "decision", DreamDecision.class));
            decision.put("note", optionalText(row, "note"));
            decisions.add(decision);
        }
        return decisions;
    }

    // ----------------------------------------------------------------- progress

    private Object addProgressNote(JsonNode args) {
        TaskItemResponse task = support.resolveTask(requiredText(args, "task"));
        BigDecimal after = optionalNumber(args, "progress");
        if (after == null) {
            throw new McpToolException("Give the new progress, 0 to 100.");
        }
        BigDecimal before = Objects.requireNonNullElse(task.progressPercent(), BigDecimal.ZERO);
        ProgressLogRequest request = support.valid(new ProgressLogRequest(task.id(), before, after, optionalText(args, "note")));
        ProgressLogResponse log = progressLogs.createProgressLog(request);
        support.evictCaches();
        TaskItemResponse updated = support.resolveTask(String.valueOf(task.id()));
        McpRecordMerge.Diff diff = support.merge().diff(task, updated, List.of("progressPercent", "status"));
        // The note is stored with the task's values it changed, so undo can put them back.
        support.recordChange("add_progress_note", McpKind.PROGRESS.name(), log.id(), task.code(), "added", diff, null);
        return Map.of("added", Map.of("kind", "PROGRESS", "id", log.id(), "task", task.code()),
                "task", support.taskSummary(updated));
    }

    static String camel(String snake) {
        StringBuilder out = new StringBuilder();
        boolean upper = false;
        for (char c : snake.toCharArray()) {
            if (c == '_') {
                upper = true;
            } else {
                out.append(upper ? Character.toUpperCase(c) : c);
                upper = false;
            }
        }
        return out.toString();
    }
}
