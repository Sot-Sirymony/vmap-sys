package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.clearableEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.enumProp;
import static com.visionmapping.service.connector.mcp.McpArgs.names;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalNumber;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredLong;
import static com.visionmapping.service.connector.mcp.McpArgs.sent;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onKind;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.one;

import com.visionmapping.dto.request.DreamMoneyRequest;
import com.visionmapping.dto.request.HideWarningRequest;
import com.visionmapping.dto.request.SituationFieldsRequest;
import com.visionmapping.dto.request.SituationPartRequest;
import com.visionmapping.dto.request.StepCostRequest;
import com.visionmapping.dto.request.StepPaymentRequest;
import com.visionmapping.dto.response.CurrentSituationResponse;
import com.visionmapping.dto.response.DreamMoneyResponse;
import com.visionmapping.dto.response.EarlyWarningResponse;
import com.visionmapping.dto.response.StepCostResponse;
import com.visionmapping.entity.enums.Currency;
import com.visionmapping.entity.enums.EarlyWarningKind;
import com.visionmapping.entity.enums.SituationEffect;
import com.visionmapping.entity.enums.SituationEntryKind;
import com.visionmapping.entity.enums.SituationFieldType;
import com.visionmapping.entity.enums.SituationPart;
import com.visionmapping.service.CurrentSituationService;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.service.money.DreamMoneyService;
import com.visionmapping.service.money.EarlyWarningService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V150 (BRD V150, phases 2 and 3): My situation, step costs, the money for a dream and early warnings, for their
 * owner only, behind the {@code situation} permission and the AI consent (FR-150-01, FR-150-02). Every write goes
 * through the app's own service. Nothing of it is kept in the change history (NFR-148-03), so an action answers what
 * was there before and that is how it is put back (FR-150-09, FR-150-13).
 */
@Component
@RequiredArgsConstructor
public class McpCatalogSituationKinds implements McpCatalogContributor {

    private static final String NOT_SENT = "This part is marked Don't send to AI, so Claude cannot read or change it. Change it in the app.";
    private static final String BEFORE = "before";
    private static final String ASK_FIRST = "Not undone by undo_change: the answer holds what was there before.";
    private static final String GONE = "Removed for good, as in the app. The answer holds what was removed, so it can be added again.";

    private final CurrentSituationService situations;
    private final DreamMoneyService money;
    private final EarlyWarningService warnings;
    private final McpSupport support;

    @Override
    public int order() {
        return 45;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(situationKind(), stepCostKind(), dreamMoneyKind(), warningKind());
    }

    private static McpCatalogKind.McpCatalogKindBuilder privateKind() {
        return McpCatalogKind.builder().extraScope(ConnectorScopes.SITUATION);
    }

    // ------------------------------------------------------------------ My situation (phase 2)

    private McpCatalogKind situationKind() {
        Map<String, Object> part = new LinkedHashMap<>();
        part.put("part", enumProp("The part to change.", names(SituationPart.values())));
        part.put("role_title", prop("string", "WORK: current role; \"\" clears."));
        part.put("organisation", prop("string", "WORK: organisation."));
        part.put("role_since", prop("string", "WORK: since, YYYY-MM-DD."));
        part.put("duties", prop("string", "WORK: main duties."));
        part.put("background", prop("string", "BACKGROUND: a short text."));
        part.put("tools", prop("string", "RESOURCES: tools and equipment."));
        part.put("limits", prop("string", "RESOURCES: limits."));
        part.put("hours_per_week", prop("number", "RESOURCES: hours a week, 0.5 to 100."));

        Map<String, Object> row = new LinkedHashMap<>();
        row.put("title", prop("string", "The row's title, such as the skill or the role."));
        row.put("details", prop("string", "More about it."));
        row.put("start_date", prop("string", "YYYY-MM-DD; \"\" clears."));
        row.put("end_date", prop("string", "YYYY-MM-DD; \"\" clears."));
        row.put("evidence", prop("string", "An example that shows it."));
        row.put("partner", prop("string", "PERSON: a partner's code, such as P-002; \"\" clears."));
        row.put("helper", prop("string", "PERSON: a helper's code, such as H-003; \"\" clears."));
        Map<String, Object> addRow = new LinkedHashMap<>(row);
        addRow.put("row_kind", enumProp("What the row is.", names(SituationEntryKind.values())));
        Map<String, Object> changeRow = new LinkedHashMap<>(row);
        changeRow.put("row", prop("integer", "The row's id from get_record."));

        Map<String, Object> field = new LinkedHashMap<>();
        field.put("name", prop("string", "The field's name, at most 60 letters."));
        field.put("type", enumProp("The kind of value.", names(SituationFieldType.values())));
        field.put("value", prop("string", "The value; YES or NO for a yes-or-no field."));
        field.put("currency", clearableEnum("For money.", names(Currency.values())));
        field.put("effect", enumProp("How it affects your dreams.", names(SituationEffect.values())));
        Map<String, Object> changeField = new LinkedHashMap<>(field);
        changeField.put("field", prop("integer", "The field's id from get_record."));
        Map<String, Object> rowId = Map.of("row", prop("integer", "The row's id."));
        Map<String, Object> fieldId = Map.of("field", prop("integer", "The field's id."));

        return privateKind()
                .name("my_situation").store("SITUATION").label("My situation")
                .description("What the user has today (V134): work, background, skills, resources and their own fields. Read it "
                        + "before comparing with a dream. Do not add ID or bank numbers, savings, salary, religion, health or family status.")
                .key(McpCatalogKind.Key.SINGLE)
                .list(query -> one(view(situations.mine())))
                .get(id -> view(situations.mine()))
                .actions(actions(
                        onKind("update_part", "Changes only the fields sent of one part.", part, List.of("part"), ASK_FIRST,
                                (id, in) -> updatePart(in)),
                        onKind("add_row", "Adds an earlier role, education, certificate, language, skill or person.", addRow,
                                List.of("row_kind", "title"), "Take it back with remove_row.", (id, in) -> addRow(in)),
                        onKind("change_row", "Changes only the fields sent of one row.", changeRow, List.of("row"), ASK_FIRST,
                                (id, in) -> changeRow(in)),
                        onKind("remove_row", "Removes one row. Ask the user first.", rowId, List.of("row"), GONE,
                                (id, in) -> removeRow(requiredLong(in, "row"))),
                        onKind("add_field", "Adds a field of the user's own, at most 10.", field,
                                List.of("name", "type", "value", "effect"), "Take it back with remove_field.", (id, in) -> addField(in)),
                        onKind("change_field", "Changes only what is sent of one own field.", changeField, List.of("field"), ASK_FIRST,
                                (id, in) -> changeField(in)),
                        onKind("remove_field", "Removes one own field. Ask the user first.", fieldId, List.of("field"), GONE,
                                (id, in) -> removeField(requiredLong(in, "field"))),
                        onKind("still_right", "Records that My situation is still right today.", Map.of(), List.of(), "Nothing to undo.",
                                (id, in) -> view(situations.stillRight()))))
                .build();
    }

    /** FR-150-04, FR-150-05: everything except what is marked Don't send to AI. */
    private Map<String, Object> view(CurrentSituationResponse now) {
        Set<SituationPart> withheld = Set.copyOf(now.noAiParts());
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("started", now.started());
        if (!withheld.contains(SituationPart.WORK)) {
            put(answer, "role_title", now.roleTitle());
            put(answer, "organisation", now.organisation());
            put(answer, "role_since", now.roleSince());
            put(answer, "duties", now.duties());
        }
        if (!withheld.contains(SituationPart.BACKGROUND)) {
            put(answer, "background", now.background());
        }
        if (!withheld.contains(SituationPart.RESOURCES)) {
            put(answer, "tools", now.tools());
            put(answer, "limits", now.limits());
            put(answer, "hours_per_week", now.hoursPerWeek());
        }
        answer.put("rows", now.entries().stream().filter(entry -> !withheld.contains(entry.kind().part())).map(this::row).toList());
        answer.put("own_fields", now.fields().stream().filter(field -> !field.noAi()).map(this::field).toList());
        if (!withheld.isEmpty()) {
            answer.put("not_sent", now.noAiParts());
        }
        put(answer, "checked_at", now.checkedAt());
        answer.put("check_due", now.checkDue());
        return answer;
    }

    private static void put(Map<String, Object> answer, String key, @Nullable Object value) {
        if (value != null) {
            answer.put(key, value);
        }
    }

    private Map<String, Object> row(CurrentSituationResponse.Entry entry) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", entry.id());
        row.put("row_kind", entry.kind());
        row.put("title", entry.title());
        put(row, "details", entry.details());
        put(row, "start_date", entry.startDate());
        put(row, "end_date", entry.endDate());
        put(row, "evidence", entry.evidence());
        if (entry.partnerId() != null) {
            row.put("partner", support.summary(McpKind.PARTNER, support.records().get(McpKind.PARTNER, entry.partnerId())));
        }
        if (entry.helperId() != null) {
            row.put("helper", support.summary(McpKind.HELPER, support.records().get(McpKind.HELPER, entry.helperId())));
        }
        return row;
    }

    private Map<String, Object> field(CurrentSituationResponse.Field field) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", field.id());
        row.put("name", field.name());
        row.put("type", field.type());
        row.put("value", field.value());
        put(row, "currency", field.currency());
        row.put("effect", field.effect());
        return row;
    }

    private CurrentSituationResponse open(SituationPart part) {
        CurrentSituationResponse now = situations.mine();
        if (now.noAiParts().contains(part)) {
            throw new McpToolException(NOT_SENT);
        }
        return now;
    }

    private Map<String, Object> updatePart(JsonNode in) {
        SituationPart part = optionalEnum(in, "part", SituationPart.class);
        if (part == null) {
            throw new McpToolException("Give part: one of " + names(SituationPart.values()) + ".");
        }
        CurrentSituationResponse now = open(part);
        List<String> own = switch (part) {
            case WORK -> List.of("role_title", "organisation", "role_since", "duties");
            case BACKGROUND -> List.of("background");
            case RESOURCES -> List.of("tools", "limits", "hours_per_week");
            case SKILLS -> List.of();
        };
        List<String> given = new ArrayList<>();
        in.properties().forEach(entry -> {
            if (!"part".equals(entry.getKey())) {
                given.add(entry.getKey());
            }
        });
        if (given.isEmpty() || !own.containsAll(given)) {
            throw new McpToolException("Nothing was saved: " + (own.isEmpty() ? "skills are rows; use add_row, change_row or remove_row."
                    : "the part " + part + " takes " + String.join(", ", own) + "."));
        }
        Map<String, Object> before = new LinkedHashMap<>();
        Map<String, Object> was = view(now);
        given.forEach(name -> before.put(name, was.getOrDefault(name, "")));
        LocalDate since = sent(in, "role_since") ? optionalDate(in, "role_since") : now.roleSince();
        CurrentSituationResponse after = situations.savePart(part, support.valid(new SituationPartRequest(
                text(in, "role_title", now.roleTitle()), text(in, "organisation", now.organisation()), since,
                text(in, "duties", now.duties()), text(in, "background", now.background()), text(in, "tools", now.tools()),
                text(in, "limits", now.limits()),
                sent(in, "hours_per_week") ? optionalNumber(in, "hours_per_week") : now.hoursPerWeek(),
                entries(now, part), false, now.privateParts().contains(part))));
        return changed(before, view(after));
    }

    /** The sent text, or what is saved when the field was not sent; "" clears. */
    @Nullable
    private static String text(JsonNode in, String name, @Nullable String saved) {
        return sent(in, name) ? optionalText(in, name) : saved;
    }

    /** The rows of one part as the app saves them, so saving a part keeps them. */
    private static List<SituationPartRequest.Entry> entries(CurrentSituationResponse now, SituationPart part) {
        return new ArrayList<>(now.entries().stream().filter(entry -> entry.kind().part() == part)
                .map(entry -> new SituationPartRequest.Entry(entry.id(), entry.kind(), entry.title(), entry.details(), entry.startDate(),
                        entry.endDate(), entry.evidence(), entry.source(), entry.partnerId(), entry.helperId()))
                .toList());
    }

    private CurrentSituationResponse saveRows(CurrentSituationResponse now, SituationPart part, List<SituationPartRequest.Entry> rows) {
        return situations.savePart(part, support.valid(new SituationPartRequest(now.roleTitle(), now.organisation(), now.roleSince(),
                now.duties(), now.background(), now.tools(), now.limits(), now.hoursPerWeek(), rows, false,
                now.privateParts().contains(part))));
    }

    private Map<String, Object> addRow(JsonNode in) {
        SituationEntryKind kind = optionalEnum(in, "row_kind", SituationEntryKind.class);
        if (kind == null) {
            throw new McpToolException("Give row_kind: one of " + names(SituationEntryKind.values()) + ".");
        }
        CurrentSituationResponse now = open(kind.part());
        List<SituationPartRequest.Entry> rows = entries(now, kind.part());
        rows.add(entry(in, new SituationPartRequest.Entry(null, kind, "", null, null, null, null, null, null, null)));
        Set<Long> had = now.entries().stream().map(CurrentSituationResponse.Entry::id).collect(java.util.stream.Collectors.toSet());
        CurrentSituationResponse after = saveRows(now, kind.part(), rows);
        return Map.of("added", after.entries().stream().filter(row -> !had.contains(row.id())).map(this::row).toList());
    }

    /** The row with what was sent laid over it. */
    private SituationPartRequest.Entry entry(JsonNode in, SituationPartRequest.Entry saved) {
        String title = text(in, "title", saved.title());
        if (title == null || title.isBlank()) {
            throw new McpToolException("A row needs a title.");
        }
        return new SituationPartRequest.Entry(saved.id(), saved.kind(), title, text(in, "details", saved.details()),
                sent(in, "start_date") ? optionalDate(in, "start_date") : saved.startDate(),
                sent(in, "end_date") ? optionalDate(in, "end_date") : saved.endDate(),
                text(in, "evidence", saved.evidence()), saved.source(),
                sent(in, "partner") ? linked(in, "partner", McpKind.PARTNER) : saved.partnerId(),
                sent(in, "helper") ? linked(in, "helper", McpKind.HELPER) : saved.helperId());
    }

    @Nullable
    private Long linked(JsonNode in, String name, McpKind kind) {
        String ref = optionalText(in, name);
        return ref == null ? null : support.records().id(support.records().find(kind, ref));
    }

    private CurrentSituationResponse.Entry existing(CurrentSituationResponse now, Long rowId) {
        CurrentSituationResponse.Entry found = now.entries().stream().filter(entry -> entry.id().equals(rowId)).findFirst()
                .orElseThrow(() -> McpToolException.notFound("No row of My situation has the id " + rowId + "."));
        if (now.noAiParts().contains(found.kind().part())) {
            throw new McpToolException(NOT_SENT);
        }
        return found;
    }

    private Map<String, Object> changeRow(JsonNode in) {
        Long rowId = requiredLong(in, "row");
        CurrentSituationResponse now = situations.mine();
        CurrentSituationResponse.Entry found = existing(now, rowId);
        SituationPart part = found.kind().part();
        List<SituationPartRequest.Entry> rows = entries(now, part);
        rows.replaceAll(row -> rowId.equals(row.id()) ? entry(in, row) : row);
        CurrentSituationResponse after = saveRows(now, part, rows);
        return changed(row(found), row(existing(after, rowId)));
    }

    private Map<String, Object> removeRow(Long rowId) {
        CurrentSituationResponse now = situations.mine();
        CurrentSituationResponse.Entry found = existing(now, rowId);
        Map<String, Object> removed = row(found);
        List<SituationPartRequest.Entry> rows = entries(now, found.kind().part());
        rows.removeIf(row -> rowId.equals(row.id()));
        saveRows(now, found.kind().part(), rows);
        return Map.of("removed", removed);
    }

    private static Map<String, Object> changed(Object before, Object after) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put(BEFORE, before);
        answer.put("now", after);
        return answer;
    }

    /** Every own field as the app saves them, the marked ones too, so they stay as they were (FR-150-05). */
    private static List<SituationFieldsRequest.Field> fields(CurrentSituationResponse now) {
        return new ArrayList<>(now.fields().stream().map(field -> new SituationFieldsRequest.Field(field.id(), field.name(),
                field.type(), field.value(), field.currency(), field.effect(), field.noAi(), field.keepPrivate())).toList());
    }

    private CurrentSituationResponse saveFields(List<SituationFieldsRequest.Field> fields) {
        return situations.saveFields(support.valid(new SituationFieldsRequest(fields)));
    }

    private Map<String, Object> addField(JsonNode in) {
        CurrentSituationResponse now = situations.mine();
        List<SituationFieldsRequest.Field> fields = fields(now);
        fields.add(field(in, new SituationFieldsRequest.Field(null, "", null, "", null, null, false, false)));
        Set<Long> had = now.fields().stream().map(CurrentSituationResponse.Field::id).collect(java.util.stream.Collectors.toSet());
        return Map.of("added", saveFields(fields).fields().stream().filter(field -> !had.contains(field.id())).map(this::field).toList());
    }

    private SituationFieldsRequest.Field field(JsonNode in, SituationFieldsRequest.Field saved) {
        SituationFieldType type = sent(in, "type") ? optionalEnum(in, "type", SituationFieldType.class) : saved.type();
        SituationEffect effect = sent(in, "effect") ? optionalEnum(in, "effect", SituationEffect.class) : saved.effect();
        String name = text(in, "name", saved.name());
        String value = text(in, "value", saved.value());
        if (name == null || type == null || value == null || effect == null) {
            throw new McpToolException("A field needs name, type, value and effect.");
        }
        return new SituationFieldsRequest.Field(saved.id(), name, type, value,
                sent(in, "currency") ? optionalEnum(in, "currency", Currency.class) : saved.currency(), effect,
                saved.noAi(), saved.keepPrivate());
    }

    /** A marked field is not found, as it was never answered. */
    private CurrentSituationResponse.Field ownField(CurrentSituationResponse now, Long fieldId) {
        return now.fields().stream().filter(field -> field.id().equals(fieldId) && !field.noAi()).findFirst()
                .orElseThrow(() -> McpToolException.notFound("No own field of My situation has the id " + fieldId + "."));
    }

    private Map<String, Object> changeField(JsonNode in) {
        Long fieldId = requiredLong(in, "field");
        CurrentSituationResponse now = situations.mine();
        Map<String, Object> before = field(ownField(now, fieldId));
        List<SituationFieldsRequest.Field> fields = fields(now);
        fields.replaceAll(saved -> fieldId.equals(saved.id()) ? field(in, saved) : saved);
        return changed(before, field(ownField(saveFields(fields), fieldId)));
    }

    private Map<String, Object> removeField(Long fieldId) {
        CurrentSituationResponse now = situations.mine();
        Map<String, Object> removed = field(ownField(now, fieldId));
        List<SituationFieldsRequest.Field> fields = fields(now);
        fields.removeIf(field -> fieldId.equals(field.id()));
        saveFields(fields);
        return Map.of("removed", removed);
    }

    // ------------------------------------------------------------------ costs, money and warnings (phase 3)

    private McpCatalogKind stepCostKind() {
        Map<String, Object> estimate = Map.of("estimated_cost",
                prop("string", "An amount in the dream's currency; \"\" = not known, 0 = free."));
        Map<String, Object> payment = new LinkedHashMap<>();
        payment.put("paid_cost", prop("number", "What it really cost."));
        payment.put("paid_on", prop("string", "The day it was paid, YYYY-MM-DD, not in the future."));
        return privateKind()
                .name("step_cost").store("STEPCOST").label("step cost")
                .description("What a step costs and what was paid for it (V134). id is the step's code. It does not complete the step.")
                .parent(McpKind.STEP).key(McpCatalogKind.Key.PARENT)
                .list(query -> query.parentId() == null ? List.of() : one(money.ofStep(query.parentId())))
                .get(money::ofStep)
                .actions(actions(
                        onRecord("set_cost", "Saves the estimated cost.", estimate, List.of("estimated_cost"), ASK_FIRST,
                                (stepId, in) -> changed(cost(money.ofStep(stepId)), cost(money.saveEstimate(stepId,
                                        support.valid(new StepCostRequest(optionalNumber(in, "estimated_cost"))).estimatedCost())))),
                        onRecord("pay", "Marks the step paid.", payment, List.of("paid_cost", "paid_on"), "Take it back with undo_payment.",
                                (stepId, in) -> changed(cost(money.ofStep(stepId)), cost(money.pay(stepId, support.valid(
                                        new StepPaymentRequest(optionalNumber(in, "paid_cost"), optionalDate(in, "paid_on"))))))),
                        onRecord("undo_payment", "Takes back that the step was paid; the estimate stays.", Map.of(), List.of(), ASK_FIRST,
                                (stepId, in) -> changed(cost(money.ofStep(stepId)), cost(money.undoPayment(stepId))))))
                .build();
    }

    private static Map<String, Object> cost(StepCostResponse cost) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("step_id", cost.stepId());
        row.put("currency", cost.currency());
        put(row, "estimated_cost", cost.estimatedCost());
        put(row, "paid_cost", cost.paidCost());
        put(row, "paid_on", cost.paidOn());
        return row;
    }

    private McpCatalogKind dreamMoneyKind() {
        Map<String, Object> inputs = new LinkedHashMap<>();
        inputs.put("money_left", prop("string", "What is left today for this dream; \"\" = none given. Saving starts the count again."));
        inputs.put("money_monthly", prop("string", "Added each month; \"\" clears. Kept when not sent."));
        inputs.put("currency", enumProp("Kept when not sent. Amounts are not converted.", names(Currency.values())));
        return privateKind()
                .name("dream_money").store("DREAMMONEY").label("money for a dream")
                .description("The money set aside for a dream and what its steps cost, by goal and step (V134). id is the dream's code.")
                .parent(McpKind.DREAM).key(McpCatalogKind.Key.PARENT)
                .list(query -> query.parentId() == null ? List.of() : one(money.ofDream(query.parentId())))
                .get(money::ofDream)
                .actions(actions(onRecord("save", "Saves the money as it is today. Ask the user what is left today first.", inputs,
                        List.of("money_left"), ASK_FIRST, this::saveMoney)))
                .build();
    }

    private Object saveMoney(Long dreamId, JsonNode in) {
        DreamMoneyResponse now = money.ofDream(dreamId);
        Currency currency = optionalEnum(in, "currency", Currency.class);
        BigDecimal monthly = sent(in, "money_monthly") ? optionalNumber(in, "money_monthly") : now.moneyMonthly();
        DreamMoneyResponse after = money.saveMoney(dreamId, support.valid(new DreamMoneyRequest(
                currency == null ? now.currency() : currency, optionalNumber(in, "money_left"), monthly)));
        return changed(totals(now), totals(after));
    }

    private static Map<String, Object> totals(DreamMoneyResponse of) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("currency", of.currency());
        put(row, "money_left", of.moneyLeft());
        put(row, "money_monthly", of.moneyMonthly());
        put(row, "given_on", of.givenOn());
        put(row, "left_now", of.leftNow());
        row.put("total_cost", of.total());
        row.put("paid", of.paid());
        row.put("steps_without_cost", of.withoutCost());
        return row;
    }

    private McpCatalogKind warningKind() {
        Map<String, Object> which = Map.of("warning", enumProp("The warning's kind.", names(Arrays.stream(EarlyWarningKind.values())
                .filter(kind -> !McpPlanChecklist.SHOWN_KINDS.contains(kind)).toArray(EarlyWarningKind[]::new))));
        return privateKind()
                .name("early_warning").store("WARNING").label("early warning")
                .description("A dream's early warnings about money, missing costs and an old My situation (V134). The others are on "
                        + "plan_status, view warnings. id is the dream's code.")
                .parent(McpKind.DREAM).key(McpCatalogKind.Key.PARENT)
                .list(query -> query.parentId() == null ? List.of() : List.copyOf(privateWarnings(query.parentId())))
                .get(dreamId -> Map.of("warnings", privateWarnings(dreamId)))
                .actions(actions(
                        onRecord("hide", "Hides a warning until its figures change.", which, List.of("warning"), "Show it again with show.",
                                (dreamId, in) -> hide(dreamId, in, true)),
                        onRecord("show", "Shows a hidden warning again.", which, List.of("warning"), "Hide it again with hide.",
                                (dreamId, in) -> hide(dreamId, in, false))))
                .build();
    }

    /** Only the warnings plan_status leaves out, so each warning is answered in one place. */
    private List<EarlyWarningResponse> privateWarnings(Long dreamId) {
        return warnings.ofDream(dreamId).stream().filter(warning -> !McpPlanChecklist.SHOWN_KINDS.contains(warning.kind())).toList();
    }

    private Object hide(Long dreamId, JsonNode in, boolean hidden) {
        EarlyWarningKind kind = optionalEnum(in, "warning", EarlyWarningKind.class);
        EarlyWarningResponse warning = privateWarnings(dreamId).stream().filter(row -> row.kind() == kind).findFirst()
                .orElseThrow(() -> McpToolException.notFound("The dream has no such warning now. Use get_record to see them."));
        warnings.hide(dreamId, support.valid(new HideWarningRequest(warning.kind(), warning.figures(), hidden)));
        return Map.of("warning", warning.kind(), "hidden", hidden);
    }
}
