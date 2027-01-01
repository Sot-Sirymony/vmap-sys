package com.visionmapping.service.connector.mcp;

import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.entity.enums.DreamStatus;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GrowthSummaryService;
import com.visionmapping.service.ReviewPeriodService;
import com.visionmapping.service.ReviewService;
import com.visionmapping.service.support.ArchiveFilter;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V152 (FR-152-01 to 07): the monthly review as the app's guided page starts
 * it: the month's review, the dreams to decide on, what happened in the month
 * and the vision check. Read only: changes go through the review tools.
 */
@Component
@RequiredArgsConstructor
public class McpCatalogMonthlyKinds implements McpCatalogContributor {

    private static final List<String> PERIOD_LISTS = List.of("completed", "stuck", "overdue", "waitingRequests", "missing");

    private final ReviewService reviews;
    private final ReviewPeriodService periods;
    private final DreamService dreams;
    private final GrowthSummaryService summary;
    private final McpDetails details;
    private final McpSupport support;

    @Override
    public int order() {
        return 12;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(McpCatalogKind.builder()
                .name("monthly_review").store("MONTHREV").label("monthly review")
                .description("A month's review: saved answers, dreams to decide on, what happened. id is any date in the month. "
                        + "Read it before writing: then save with add_review (review_type MONTHLY) or change with update_review; "
                        + "archive_item with kind review removes it. list_records lists the monthly reviews.")
                .key(McpCatalogKind.Key.DATE)
                .list(query -> rows(query.includeArchived()))
                .get(day -> month(LocalDate.ofEpochDay(day)))
                .build());
    }

    /** The monthly reviews, the unfinished first and then the latest. */
    private List<ReviewResponse> monthly(ArchiveFilter filter) {
        return reviews.listReviews(filter).stream()
                .filter(review -> review.reviewType() == ReviewType.MONTHLY)
                .sorted(Comparator.comparing(ReviewResponse::reviewDate).thenComparing(ReviewResponse::id).reversed())
                .toList();
    }

    private List<Map<String, Object>> rows(boolean includeArchived) {
        return monthly(ArchiveFilter.of(includeArchived)).stream().map(review -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("month", YearMonth.from(review.reviewDate()).toString());
            row.put("review_id", review.id());
            row.put("review_date", review.reviewDate().toLocalDate().toString());
            row.put("draft", review.draft());
            row.put("archived", review.archived());
            row.put("dream_decisions", review.dreamDecisions().size());
            row.put("top_items", review.topItems().size());
            return row;
        }).toList();
    }

    private Map<String, Object> month(LocalDate day) {
        YearMonth month = YearMonth.from(day);
        List<ReviewResponse> ofMonth = monthly(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(review -> YearMonth.from(review.reviewDate()).equals(month))
                .sorted(Comparator.comparing((ReviewResponse review) -> !review.draft()))
                .toList();
        ReviewResponse review = ofMonth.isEmpty() ? null : ofMonth.get(0);

        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("month", month.toString());
        answer.put("start", month.atDay(1).toString());
        answer.put("end", month.atEndOfMonth().toString());
        answer.put("review", review == null ? null : plain(support.merge().tree(details.of(McpKind.REVIEW, review))));
        if (ofMonth.size() > 1) {
            answer.put("other_review_ids", ofMonth.stream().skip(1).map(ReviewResponse::id).toList());
        }
        answer.put("dreams_to_decide", dreamsToDecide(review));

        JsonNode period = support.merge().tree(periods.period(ReviewType.MONTHLY, day));
        for (String name : PERIOD_LISTS) {
            List<Object> items = new ArrayList<>();
            period.path(name).forEach(item -> items.add(plain(item)));
            String key = McpSupport.snake(name);
            answer.put(key, items.size() > McpArgs.MAX_LIST ? items.subList(0, McpArgs.MAX_LIST) : items);
            if (items.size() > McpArgs.MAX_LIST) {
                answer.put(key + "_total", items.size());
            }
        }

        JsonNode check = support.merge().tree(summary.monthly(month.toString())).path("visionCheck");
        Map<String, Object> vision = new LinkedHashMap<>();
        for (String field : List.of("dreamId", "dreamTitle", "stillFits", "checkedOn", "nextMonthFocus", "open", "opensOn")) {
            JsonNode value = check.path(field);
            if (!value.isMissingNode() && !value.isNull()) {
                vision.put(McpSupport.snake(field), value);
            }
        }
        answer.put("vision_check", vision);
        answer.put("next", next(review));
        return answer;
    }

    /** FR-151-03, as the page does: every active dream, and any dream this review already decided on. */
    private List<Map<String, Object>> dreamsToDecide(@Nullable ReviewResponse review) {
        Map<Long, ReviewResponse.ReviewDreamDecisionResponse> decided = new LinkedHashMap<>();
        if (review != null) {
            review.dreamDecisions().forEach(decision -> decided.put(decision.dreamId(), decision));
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        for (DreamResponse dream : dreams.listDreams(ArchiveFilter.ACTIVE_ONLY)) {
            if (dream.status() != DreamStatus.ACTIVE && !decided.containsKey(dream.id())) {
                continue;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("code", dream.code());
            row.put("title", dream.title());
            row.put("status", dream.status().name());
            row.put("progress", dream.progressPercent());
            ReviewResponse.ReviewDreamDecisionResponse decision = decided.get(dream.id());
            if (decision != null) {
                row.put("decision", decision.decision());
                if (decision.note() != null) {
                    row.put("note", decision.note());
                }
            }
            rows.add(row);
        }
        return rows;
    }

    private static String next(@Nullable ReviewResponse review) {
        if (review == null) {
            return "No review of this month yet. Ask the user about each dream, then save it with add_review, review_type "
                    + "MONTHLY, draft true and review_date in this month.";
        }
        if (review.draft()) {
            return "An unfinished review: change it with update_review, and finish it with draft false when the user agrees.";
        }
        return "This month's review is finished. Change single details with update_review if the user asks.";
    }

    /** The same JSON with snake_case names and no empty values. */
    private static Object plain(JsonNode node) {
        if (node.isObject()) {
            Map<String, Object> out = new LinkedHashMap<>();
            node.properties().forEach(entry -> {
                if (!entry.getValue().isNull()) {
                    out.put(McpSupport.snake(entry.getKey()), plain(entry.getValue()));
                }
            });
            return out;
        }
        if (node.isArray()) {
            List<Object> out = new ArrayList<>();
            node.forEach(item -> out.add(plain(item)));
            return out;
        }
        return node;
    }
}
