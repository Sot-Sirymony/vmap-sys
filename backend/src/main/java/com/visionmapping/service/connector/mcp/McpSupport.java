package com.visionmapping.service.connector.mcp;

import com.visionmapping.dto.response.VisionAreaResponse;
import com.visionmapping.dto.response.HiddenByResponse;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalEnum;
import static com.visionmapping.service.connector.mcp.McpArgs.parseId;
import static com.visionmapping.service.connector.mcp.McpArgs.text;

import com.visionmapping.dto.response.DailyPlanResponse;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.ObstacleHelperLinkResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.entity.enums.EnergyDemand;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.security.ConnectorAuthentication;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.connector.ConnectorProperties;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import com.visionmapping.service.support.UserCacheEvictor;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V72.1: what the connector tools share: finding records, short summaries,
 * partial edits and the "via Claude" change history with before and after
 * values (FR-72.1-11, FR-72.1-33).
 */
@Component
@RequiredArgsConstructor
public class McpSupport {

    private final DreamService dreams;
    private final GoalService goals;
    private final VisionStepService steps;
    private final TaskItemService tasks;
    private final McpRecords records;
    private final McpRecordMerge merge;
    private final EntityLookup lookup;
    private final ConnectorProperties properties;
    private final ConnectorChangeRepository changes;
    private final Validator validator;
    private final Clock clock;
    private final UserCacheEvictor cacheEvictor;

    McpRecords records() {
        return records;
    }

    McpRecordMerge merge() {
        return merge;
    }

    Clock clock() {
        return clock;
    }

    String frontendUrl() {
        return properties.frontendUrl();
    }

    // ------------------------------------------------------------------ resolving

    DreamResponse resolveDream(String ref) {
        List<DreamResponse> all = dreams.listDreams(ArchiveFilter.ACTIVE_ONLY);
        String upper = ref.strip().toUpperCase(Locale.ROOT);
        Long id = parseId(ref);
        List<DreamResponse> found = all.stream()
                .filter(dream -> upper.equals(dream.code()) || (id != null && id.equals(dream.id())))
                .toList();
        if (found.isEmpty()) {
            String lower = ref.strip().toLowerCase(Locale.ROOT);
            found = all.stream().filter(dream -> dream.title() != null && dream.title().toLowerCase(Locale.ROOT).contains(lower)).toList();
        }
        if (found.size() == 1) {
            return found.get(0);
        }
        if (found.isEmpty()) {
            throw McpToolException.notFound("No dream matches \"" + ref + "\". Use list_dreams to see the user's dreams.");
        }
        throw new McpToolException("More than one dream matches \"" + ref + "\": "
                + String.join(", ", found.stream().map(DreamResponse::code).toList()) + ". Use the code.");
    }

    GoalResponse resolveGoal(String ref) {
        return resolve(goals.listGoals(ArchiveFilter.ACTIVE_ONLY), GoalResponse::code, GoalResponse::id, ref, "goal");
    }

    VisionStepResponse resolveStep(String ref) {
        return resolve(steps.listSteps(ArchiveFilter.ACTIVE_ONLY), VisionStepResponse::code, VisionStepResponse::id, ref, "step");
    }

    TaskItemResponse resolveTask(String ref) {
        return resolve(tasks.listTasks(ArchiveFilter.ACTIVE_ONLY), TaskItemResponse::code, TaskItemResponse::id, ref, "task");
    }

    static <T> T resolve(List<T> all, Function<T, String> code, Function<T, Long> id, String ref, String label) {
        Long wanted = parseId(ref);
        String upper = ref.strip().toUpperCase(Locale.ROOT);
        return all.stream()
                .filter(item -> upper.equals(code.apply(item)) || (wanted != null && wanted.equals(id.apply(item))))
                .findFirst()
                .orElseThrow(() -> McpToolException.notFound("No open " + label + " matches \"" + ref
                        + "\". Use find_items to look it up."));
    }

    static <T> T byCode(List<T> all, Function<T, String> code, String wanted, String label) {
        return all.stream().filter(item -> wanted.equals(code.apply(item))).findFirst()
                .orElseThrow(() -> McpToolException.notFound("No " + label + " has the code " + wanted + "."));
    }

    // ------------------------------------------------------------------ editing

    /** The result of one edit: the record after it and the fields it changed. */
    record Edit(Object after, McpRecordMerge.Diff diff) {
    }

    /**
     * Changes only the given request fields of one record (FR-72.1-01 to 06),
     * through the app's own update service, and stores what changed.
     */
    Edit edit(String tool, McpKind kind, Object current, Map<String, ?> fieldChanges, @Nullable String batchId) {
        return edit(tool, kind, current, fieldChanges, batchId, Map::of);
    }

    /** V148 (FR-148-13): the same, with what else the save changed, which its undo needs. */
    Edit edit(String tool, McpKind kind, Object current, Map<String, ?> fieldChanges, @Nullable String batchId,
              Supplier<Map<String, Object>> alsoBefore) {
        Class<?> type = Objects.requireNonNull(records.requestType(kind));
        Object request = valid(merge.merge(current, type, fieldChanges));
        Long id = records.id(current);
        Object after = records.update(kind, id, request, fieldChanges);
        McpRecordMerge.Diff diff = merge.diff(current, after, McpRecordMerge.fields(type));
        if (!diff.isEmpty()) {
            recordChange(tool, kind.name(), id, records.code(after), "updated",
                    withMore(withPlace(kind, current, diff), alsoBefore.get()), batchId);
        }
        return new Edit(after, diff);
    }

    private McpRecordMerge.Diff withMore(McpRecordMerge.Diff diff, Map<String, Object> more) {
        if (more.isEmpty()) {
            return diff;
        }
        Map<String, JsonNode> before = new LinkedHashMap<>(diff.before());
        more.forEach((name, value) -> before.put(name, merge.tree(value)));
        return new McpRecordMerge.Diff(before, diff.after());
    }

    /** V115 (FR-115-04): a goal or task moved to another parent goes to the end there, so its undo needs the old place. */
    private McpRecordMerge.Diff withPlace(McpKind kind, Object current, McpRecordMerge.Diff diff) {
        if ((kind != McpKind.GOAL && kind != McpKind.TASK) || !diff.after().containsKey(McpPlanOps.parentField(kind))) {
            return diff;
        }
        Map<String, JsonNode> before = new LinkedHashMap<>(diff.before());
        before.put(McpPlanOps.PLACE, merge.value(current, "sortOrder"));
        return new McpRecordMerge.Diff(before, diff.after());
    }

    /** FR-72.1-11: the new values, the fields that changed and the app link. */
    Map<String, Object> editAnswer(McpKind kind, Edit edit) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("updated", summary(kind, edit.after()));
        answer.put("changed", edit.diff().after().keySet().stream().map(McpSupport::snake).toList());
        if (edit.diff().isEmpty()) {
            answer.put("note", "Nothing changed: the values were already set.");
        }
        return answer;
    }

    static String snake(String camel) {
        return camel.replaceAll("([a-z0-9])([A-Z])", "$1_$2").toLowerCase(Locale.ROOT);
    }

    // ---------------------------------------------------------------- summaries

    /** A short summary of any record, for kinds without their own. */
    Map<String, Object> summary(McpKind kind, Object response) {
        if (response instanceof DreamResponse dream) {
            return dreamSummary(dream);
        }
        if (response instanceof GoalResponse goal) {
            return goalSummary(goal);
        }
        if (response instanceof VisionStepResponse step) {
            return stepSummary(step);
        }
        if (response instanceof TaskItemResponse task) {
            return taskSummary(task);
        }
        if (response instanceof ObstacleResponse obstacle) {
            return obstacleSummary(obstacle);
        }
        if (response instanceof VisionAreaResponse area) {
            Map<String, Object> item = plainSummary(kind, area);
            visibility(item, area.hidden(), area.hiddenBy());
            return item;
        }
        return plainSummary(kind, response);
    }

    /** V102.1: its own setting, and the highest hidden record when it is out of view. */
    private static void visibility(Map<String, Object> item, boolean hidden, @Nullable HiddenByResponse hiddenBy) {
        if (hidden) {
            item.put("hidden", true);
        }
        if (hiddenBy != null) {
            item.put("hidden_with", hiddenBy.code());
        }
    }

    private Map<String, Object> plainSummary(McpKind kind, Object response) {
        JsonNode node = merge.tree(response);
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", kind.name());
        item.put("id", node.path("id").asLong(0));
        for (String field : List.of("code", "name", "title", "subject", "reviewType", "reviewDate", "status", "priority",
                "supportType", "helpStatus", "followUpDate", "progressPercentAfter")) {
            JsonNode value = node.get(field);
            if (value != null && !value.isNull()) {
                item.put(snake(field), value.isNumber() ? value.numberValue() : value.asString(""));
            }
        }
        if (node.path("archived").asBoolean(false)) {
            item.put("archived", true);
        }
        item.put("link", frontendUrl() + kind.path(node.path("id").asLong(0)));
        return item;
    }

    Map<String, Object> dreamSummary(DreamResponse dream) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "DREAM");
        item.put("id", dream.id());
        item.put("code", dream.code());
        item.put("title", dream.title());
        item.put("status", text(dream.status()));
        item.put("priority", text(dream.priority()));
        item.put("start_date", text(dream.startDate()));
        item.put("target_date", text(dream.targetDate()));
        item.put("progress", dream.progressPercent());
        if (dream.archived()) {
            item.put("archived", true);
        }
        item.put("link", frontendUrl() + "/dreams/" + dream.id());
        visibility(item, dream.hidden(), dream.hiddenBy());
        return item;
    }

    Map<String, Object> goalSummary(GoalResponse goal) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "GOAL");
        item.put("id", goal.id());
        item.put("code", goal.code());
        item.put("title", goal.title());
        item.put("status", text(goal.status()));
        item.put("priority", text(goal.priority()));
        item.put("start_date", text(goal.startDate()));
        item.put("target_date", text(goal.targetDate()));
        item.put("progress", goal.progressPercent());
        if (goal.archived()) {
            item.put("archived", true);
        }
        item.put("link", frontendUrl() + "/goals/" + goal.id());
        visibility(item, goal.hidden(), goal.hiddenBy());
        return item;
    }

    Map<String, Object> stepSummary(VisionStepResponse step) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "STEP");
        item.put("id", step.id());
        item.put("code", step.code());
        item.put("title", step.title());
        item.put("status", text(step.status()));
        item.put("owner", step.owner());
        item.put("start_date", text(step.startDate()));
        item.put("target_date", text(step.targetDate()));
        item.put("progress", step.progressPercent());
        if (step.archived()) {
            item.put("archived", true);
        }
        item.put("link", frontendUrl() + "/steps/" + step.id());
        visibility(item, step.hidden(), step.hiddenBy());
        return item;
    }

    Map<String, Object> taskSummary(TaskItemResponse task) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "TASK");
        item.put("id", task.id());
        item.put("code", task.code());
        item.put("title", task.title());
        item.put("status", text(task.status()));
        item.put("owner", task.owner());
        item.put("priority", text(task.priority()));
        item.put("start_date", text(task.startDate()));
        item.put("due_date", text(task.dueDate()));
        item.put("progress", task.progressPercent());
        // FR-34.1: an empty energy reads as Neutral, as in the dashboard's Energy budget.
        item.put("energy", task.energyDemand() == null ? EnergyDemand.NEUTRAL.name() : task.energyDemand().name());
        if (task.blockerReason() != null && task.status() == WorkStatus.BLOCKED) {
            item.put("blocker_reason", task.blockerReason());
        }
        if (task.nextAction() != null) {
            item.put("next_action", task.nextAction());
        }
        if (task.archived()) {
            item.put("archived", true);
        }
        item.put("link", frontendUrl() + "/tasks/" + task.id());
        visibility(item, task.hidden(), task.hiddenBy());
        return item;
    }

    List<Map<String, Object>> planItems(@Nullable List<DailyPlanResponse.Item> items) {
        if (items == null) {
            return List.of();
        }
        return items.stream().limit(McpArgs.MAX_LIST).map(planItem -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("kind", planItem.kind().name());
            item.put("id", planItem.id());
            item.put("code", planItem.code());
            item.put("title", planItem.title());
            item.put("status", text(planItem.status()));
            item.put("due_date", text(planItem.dueDate()));
            item.put("overdue", planItem.overdue());
            item.put("dream", planItem.dreamTitle());
            if (planItem.details() != null && planItem.details().blockerReason() != null) {
                item.put("blocker_reason", planItem.details().blockerReason());
            }
            if (planItem.details() != null && planItem.details().nextAction() != null) {
                item.put("next_action", planItem.details().nextAction());
            }
            String path = planItem.kind() == DailyPlanResponse.Kind.TASK ? "/tasks/" : "/steps/";
            item.put("link", frontendUrl() + path + planItem.id());
            return item;
        }).toList();
    }

    /** An obstacle without its conflict and criticism fields (BR-72-04). */
    Map<String, Object> obstacleSummary(ObstacleResponse obstacle) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", "OBSTACLE");
        item.put("id", obstacle.id());
        item.put("title", obstacle.title());
        item.put("type", text(obstacle.obstacleType()));
        item.put("severity", text(obstacle.severity()));
        item.put("status", text(obstacle.status()));
        if (obstacle.solution() != null) {
            item.put("solution", obstacle.solution());
        }
        item.put("helpers", obstacle.helpers() == null ? 0 : obstacle.helpers().size());
        // V148 (FR-148-04): what to do next, as the Obstacles page says it.
        if (obstacle.nextStep() != null) {
            item.put("next_step", obstacle.nextStep());
        }
        if (McpObstacles.needsStep(obstacle)) {
            item.put("needs_step", true);
        }
        if (obstacle.archived()) {
            item.put("archived", true);
        }
        return item;
    }

    Map<String, Object> helperLinkSummary(ObstacleHelperLinkResponse helper) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("helper_id", helper.helperId());
        item.put("code", helper.code());
        item.put("name", helper.name());
        item.put("kind", text(helper.kind()));
        item.put("help_status", text(helper.helpStatus()));
        if (helper.note() != null) {
            item.put("note", helper.note());
        }
        if (helper.partnerId() != null) {
            item.put("partner", lookup.partner(helper.partnerId()).getName());
        }
        // V148 (FR-148-05).
        if (helper.askedOn() != null) {
            item.put("asked_on", text(helper.askedOn()));
        }
        if (helper.action() != null) {
            item.put("action", actionSummary(helper.action()));
        }
        if (helper.archived()) {
            item.put("archived", true);
        }
        return item;
    }

    /** V148: the task or step that acts on an obstacle or on one of its helpers. */
    static Map<String, Object> actionSummary(ObstacleHelperLinkResponse.Action action) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("kind", action.kind());
        item.put("id", action.id());
        item.put("title", action.title());
        item.put("status", text(action.status()));
        if (action.archived()) {
            item.put("archived", true);
        }
        return item;
    }

    // ------------------------------------------------------------------ history

    /** FR-72-18, FR-72.1-33: one "via Claude" change, with the values it set. */
    ConnectorChange recordChange(String tool, String kind, Long recordId, @Nullable String code, String action,
                                 McpRecordMerge.@Nullable Diff diff, @Nullable String batchId) {
        Long grantId = null;
        String appName = "Claude";
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        Long conversationId = null;
        Long messageId = null;
        AssistantCallContext.Call assistant = AssistantCallContext.current();
        if (assistant != null) {
            // V83 (FR-83-13): the in-app assistant, with the conversation and reply it came from.
            appName = AssistantCallContext.APP_NAME;
            conversationId = assistant.conversationId();
            messageId = assistant.messageId();
        } else if (authentication instanceof ConnectorAuthentication connector) {
            grantId = connector.access().grant().getId();
            appName = connector.access().grant().getClient().getName();
        }
        evictCaches();
        // V90 (FR-90-17, FR-90-30): the batch item or Claude's request this change belongs to.
        BatchCallContext.Call batch = BatchCallContext.current();
        ConnectorChange saved = changes.save(ConnectorChange.builder()
                .userId(lookup.userId())
                .grantId(grantId)
                .appName(appName.length() <= 120 ? appName : appName.substring(0, 120))
                .tool(tool)
                .recordKind(kind)
                .recordId(recordId)
                .recordCode(code == null || code.length() <= 20 ? code : code.substring(0, 20))
                .action(action)
                .changedAt(clock.instant())
                .beforeValues(diff == null ? null : merge.write(diff.before()))
                .afterValues(diff == null ? null : merge.write(diff.after()))
                .batchId(batch == null || batch.batchKey() == null ? batchId : batch.batchKey())
                .requestId(batch == null ? null : batch.requestId())
                .conversationId(conversationId)
                .messageId(messageId)
                .build());
        if (batch != null) {
            batch.made().accept(saved);
        }
        return saved;
    }

    /** Later reads in this call see its writes, and nothing read in a rolled-back try stays cached. */
    void evictCaches() {
        cacheEvictor.evictNow(lookup.userId());
    }

    ConnectorChange recordAdded(String tool, McpKind kind, Object response) {
        return recordChange(tool, kind.name(), records.id(response), records.code(response), "added", null, null);
    }

    /** The first change of an applied preview, which undoes the whole batch. */
    @Nullable
    Long firstChangeOf(String batchId) {
        List<ConnectorChange> batch = changes.findByUserIdAndBatchIdOrderByIdDesc(lookup.userId(), batchId);
        return batch.isEmpty() ? null : batch.get(batch.size() - 1).getId();
    }

    /** The grant of the calling connection, or null outside a connector call. */
    @Nullable
    Long grantId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication instanceof ConnectorAuthentication connector ? connector.access().grant().getId() : null;
    }

    // ------------------------------------------------------------------ support

    <T> T valid(T request) {
        Set<ConstraintViolation<T>> violations = validator.validate(request);
        if (!violations.isEmpty()) {
            ConstraintViolation<T> first = violations.stream()
                    .min(Comparator.comparing(violation -> violation.getPropertyPath().toString())).orElseThrow();
            throw new McpToolException(snake(first.getPropertyPath().toString()) + ": " + first.getMessage());
        }
        return request;
    }

    String defaultOwner() {
        AppUser user = lookup.currentUser();
        return user.getFullName() == null || user.getFullName().isBlank() ? "Me" : user.getFullName();
    }

    @Nullable
    String zoneName() {
        return lookup.currentUser().getTimeZone();
    }

    LocalDate today() {
        return LocalDate.now(clock.withZone(zone()));
    }

    /** The user's time zone; the server's when none is set or the stored one is not valid. */
    ZoneId zone() {
        return GrowthClock.zone(clock, lookup.currentUser());
    }

    /** V147: the vision area an argument names, or null when it is left out or empty. */
    @Nullable
    Long areaId(JsonNode args) {
        String ref = McpArgs.optionalText(args, "vision_area");
        return ref == null ? null : records.id(records.find(McpKind.AREA, ref));
    }

    static Priority priority(JsonNode args) {
        return Objects.requireNonNullElse(optionalEnum(args, "priority", Priority.class), Priority.MEDIUM);
    }

    /** Adds a field change when Claude sent the argument; "" or null clears an optional field. */
    static void put(Map<String, Object> changes, JsonNode args, String argument, String field, Function<JsonNode, Object> read) {
        if (args.has(argument)) {
            changes.put(field, read.apply(args));
        }
    }

    /** FR-74-20: a message ready for any email app: subject, plain body, the partner's email and a mailto link. */
    Map<String, Object> emailReady(com.visionmapping.dto.response.CommunicationMessageResponse message) {
        Map<String, Object> email = new LinkedHashMap<>();
        String to = null;
        if (message.partnerId() != null) {
            to = ((com.visionmapping.dto.response.PartnerResponse) records.get(McpKind.PARTNER, message.partnerId())).email();
        }
        String subject = Objects.toString(message.subject(), "");
        String body = Objects.toString(message.messageBody(), "");
        email.put("to", to);
        email.put("subject", subject);
        email.put("body", body);
        email.put("mailto", "mailto:" + (to == null ? "" : to) + "?subject=" + encode(subject) + "&body=" + encode(body));
        email.put("note", "Offer to put this in the user's email drafts with their email connector. Call mark_message_sent only "
                + "after the user says they sent it.");
        return email;
    }

    private static String encode(String text) {
        return java.net.URLEncoder.encode(text, java.nio.charset.StandardCharsets.UTF_8).replace("+", "%20");
    }
}
