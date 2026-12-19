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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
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
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;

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
    static final String ID = "integer";

    private final McpSupport support;
    private final HelperService helpers;
    private final PartnerService partners;
    private final CommunicationMessageService messages;
    private final ReviewService reviews;
    private final ProgressLogService progressLogs;

    @Override
    public int order() {
        return 30;
    }

    @Override
    public List<McpTool> tools() {
        return List.of(
                write("update_obstacle", "Update an obstacle",
                        "Changes an obstacle's title, description, type, severity, solution or status. Only the fields sent change. "
                                + "Get the obstacle id from list_blocked. Ask the user before calling.",
                        schema(Map.of("obstacle_id", prop(ID, "The obstacle's id.")
                                , "title", prop(TEXT, "New title.")
                                , "description", prop(TEXT, "New details; \"\" clears them.")
                                , "type", enumProp("What is missing.", names(ObstacleType.values()))
                                , "severity", enumProp("How serious.", names(Severity.values()))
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
                        "Changes a partner's role, organization, contact details, support type, related item, status or notes. "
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
                        "Changes a saved review's fields. Only the fields sent change. Ask the user before calling.",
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
        for (String field : List.of("audience", "purpose", "subject", "hook", "problem", "request", "benefit_to_partner",
                "expected_outcome", "message_body")) {
            fields.put(field, prop(TEXT, field.replace('_', ' ') + "."));
        }
        fields.put("follow_up_date", prop(TEXT, "YYYY-MM-DD to follow up."));
        if (adding) {
            // V74 (FR-74-44): the super-achiever pitch and the dream conversion request, mapped onto the message's parts.
            fields.put("template", enumProp("standard (default), pitch or request.", List.of("standard", "pitch", "request")));
            for (String field : List.of("who", "what_i_want", "their_gain", "their_risk_of_loss", "my_proof", "my_ask",
                    "what_i_ask", "their_benefit", "next_step")) {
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
        return fields;
    }

    // ---------------------------------------------------------------- obstacles

    private Object updateObstacle(JsonNode args) {
        Object obstacle = support.records().get(McpKind.OBSTACLE, requiredLong(args, "obstacle_id"));
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "title", "title", a -> optionalText(a, "title"));
        McpSupport.put(changes, args, "description", "description", a -> optionalText(a, "description"));
        McpSupport.put(changes, args, "type", "obstacleType", a -> optionalEnum(a, "type", ObstacleType.class));
        McpSupport.put(changes, args, "severity", "severity", a -> optionalEnum(a, "severity", Severity.class));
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
            if (link.path("helperId").asLong() == helperId) {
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
        String fallback = existing == null ? HelpStatus.TO_ASK.name() : existing.path("helpStatus").asText(HelpStatus.TO_ASK.name());
        link.put("helpStatus", status == null ? fallback : status.name());
        if (args.has("note")) {
            link.put("note", optionalText(args, "note"));
        } else if (existing != null && existing.hasNonNull("note")) {
            link.put("note", existing.get("note").asText());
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
        for (String field : List.of("audience", "purpose", "subject", "hook", "problem", "request", "benefit_to_partner",
                "expected_outcome", "message_body")) {
            McpSupport.put(changes, args, field, camel(field), a -> optionalText(a, field));
        }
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
        ReviewResponse review = reviews.createReview(request);
        support.recordAdded("add_review", McpKind.REVIEW, review);
        return Map.of("added", support.summary(McpKind.REVIEW, review));
    }

    private Object updateReview(JsonNode args) {
        Object review = support.records().get(McpKind.REVIEW, requiredLong(args, "review_id"));
        return support.editAnswer(McpKind.REVIEW, support.edit("update_review", McpKind.REVIEW, review, reviewChanges(args), null));
    }

    private Map<String, Object> reviewChanges(JsonNode args) {
        Map<String, Object> changes = new LinkedHashMap<>();
        McpSupport.put(changes, args, "review_type", "reviewType", a -> optionalEnum(a, "review_type", ReviewType.class));
        LocalDate date = optionalDate(args, "review_date");
        if (date != null) {
            changes.put("reviewDate", date.atStartOfDay());
        }
        for (String field : List.of("summary", "completed_tasks", "delayed_tasks", "blocked_tasks", "lessons_learned", "next_actions")) {
            McpSupport.put(changes, args, field, camel(field), a -> optionalText(a, field));
        }
        if (args.has("related")) {
            related(changes, optionalText(args, "related"),
                    Map.of(McpKind.AREA, "relatedVisionAreaId", McpKind.DREAM, "relatedDreamId"));
        }
        return changes;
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
