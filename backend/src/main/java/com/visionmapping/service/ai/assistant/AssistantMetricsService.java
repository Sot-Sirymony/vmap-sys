package com.visionmapping.service.ai.assistant;

import com.visionmapping.dto.response.AssistantResponses.Metrics;
import com.visionmapping.entity.AssistantToolCall;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.repository.AiUsageLogRepository;
import com.visionmapping.repository.AssistantToolCallRepository;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.service.connector.mcp.AssistantCallContext;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V83 (FR-83-28): how people use the assistant's tools, for admins. A tool
 * group used by fewer than 5 people is left out, so no one can be picked out.
 */
@Service
@RequiredArgsConstructor
public class AssistantMetricsService {

    static final int MIN_PEOPLE = 5;

    private final AssistantToolCallRepository calls;
    private final AiUsageLogRepository usage;
    private final ConnectorChangeRepository changes;
    private final com.visionmapping.repository.AppUserRepository users;
    private final Clock clock;

    @Transactional(readOnly = true)
    public Metrics metrics(int days) {
        int span = Math.max(1, Math.min(days, 365));
        Instant since = clock.instant().minus(Duration.ofDays(span));
        List<AssistantToolCall> all = calls.findByStartedAtGreaterThanEqual(since);
        long messages = usage.countByFeatureAndCreatedAtGreaterThanEqual(AssistantToolLoop.FEATURE, since);
        long toolMessages = all.stream().map(AssistantToolCall::getRootMessageId).filter(Objects::nonNull).distinct().count();
        Map<String, Long> byGroup = new HashMap<>();
        Map<String, Set<Long>> people = new HashMap<>();
        for (AssistantToolCall call : all) {
            byGroup.merge(call.getToolGroup(), 1L, Long::sum);
            people.computeIfAbsent(call.getToolGroup(), key -> new HashSet<>()).add(call.getUserId());
        }
        Map<String, Long> shown = new LinkedHashMap<>();
        for (String group : AssistantToolCatalog.GROUPS) {
            if (people.getOrDefault(group, Set.of()).size() >= MIN_PEOPLE) {
                shown.put(group, byGroup.get(group));
            }
        }
        long approved = count(all, AssistantToolCall.Status.APPROVED);
        long declined = count(all, AssistantToolCall.Status.DECLINED);
        long expired = count(all, AssistantToolCall.Status.EXPIRED);
        long undone = changes.findByAppNameAndChangedAtAfter(AssistantCallContext.APP_NAME, since).stream()
                .map(ConnectorChange::getUndoneAt).filter(Objects::nonNull).count();
        double perMessage = toolMessages == 0 ? 0 : Math.round(all.size() * 10.0 / toolMessages) / 10.0;
        long answered = approved + declined;
        double rate = answered == 0 ? 0 : Math.round(approved * 100.0 / answered) / 100.0;
        Map<Long, ConnectorChange> made = new HashMap<>();
        changes.findByAppNameAndChangedAtAfter(AssistantCallContext.APP_NAME, since).forEach(change -> made.put(change.getId(), change));
        Map<String, Long> byMode = new LinkedHashMap<>();
        for (String mode : List.of(AssistantToolLoop.MODE_CHAT, AssistantToolLoop.MODE_PAGE, AssistantToolLoop.MODE_REVIEW)) {
            List<AssistantToolCall> ofMode = all.stream().filter(call -> mode.equals(call.getMode())).toList();
            if (ofMode.stream().map(AssistantToolCall::getUserId).distinct().count() >= MIN_PEOPLE) {
                byMode.put(mode, (long) ofMode.size());
            }
        }
        long reviews = all.stream().filter(call -> AssistantToolLoop.MODE_REVIEW.equals(call.getMode()))
                .map(AssistantToolCall::getConversationId).filter(Objects::nonNull).distinct().count();
        return new Metrics(span, messages, toolMessages, shown, approved, declined, expired, undone, perMessage, rate,
                undoRate(approved, undone), byMode, reviews, byCohort(all, made));
    }

    private static double undoRate(long approved, long undone) {
        return approved == 0 ? 0 : Math.round(Math.min(undone, approved) * 100.0 / approved) / 100.0;
    }

    /** FR-84-28: per cohort, for the cohorts with at least 5 people using the tools. */
    private List<com.visionmapping.dto.response.AssistantResponses.CohortMetrics> byCohort(List<AssistantToolCall> all,
                                                                                          Map<Long, ConnectorChange> made) {
        Map<Long, String> cohortOf = new HashMap<>();
        users.findAllById(all.stream().map(AssistantToolCall::getUserId).collect(java.util.stream.Collectors.toSet()))
                .forEach(user -> {
                    if (user.getCohort() != null) {
                        cohortOf.put(user.getId(), user.getCohort().getName());
                    }
                });
        Map<String, List<AssistantToolCall>> grouped = new java.util.TreeMap<>();
        all.stream().filter(call -> cohortOf.containsKey(call.getUserId()))
                .forEach(call -> grouped.computeIfAbsent(cohortOf.get(call.getUserId()), key -> new java.util.ArrayList<>()).add(call));
        List<com.visionmapping.dto.response.AssistantResponses.CohortMetrics> rows = new java.util.ArrayList<>();
        grouped.forEach((cohort, ofCohort) -> {
            long people = ofCohort.stream().map(AssistantToolCall::getUserId).distinct().count();
            if (people < MIN_PEOPLE) {
                return;
            }
            long approved = count(ofCohort, AssistantToolCall.Status.APPROVED);
            long declined = count(ofCohort, AssistantToolCall.Status.DECLINED);
            long undone = ofCohort.stream().filter(call -> call.getStatus() == AssistantToolCall.Status.APPROVED)
                    .map(call -> made.get(call.getChangeId())).filter(Objects::nonNull)
                    .filter(change -> change.getUndoneAt() != null).count();
            long toolMessages = ofCohort.stream().map(AssistantToolCall::getRootMessageId).filter(Objects::nonNull).distinct().count();
            double rate = approved + declined == 0 ? 0 : Math.round(approved * 100.0 / (approved + declined)) / 100.0;
            rows.add(new com.visionmapping.dto.response.AssistantResponses.CohortMetrics(cohort, people, toolMessages, approved,
                    rate, undoRate(approved, undone)));
        });
        return rows;
    }

    private static long count(List<AssistantToolCall> all, AssistantToolCall.Status status) {
        return all.stream().filter(call -> call.getStatus() == status).count();
    }
}
