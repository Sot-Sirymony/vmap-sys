package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.arrayProp;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;

import com.visionmapping.dto.request.ReviewRequest;
import com.visionmapping.dto.response.InnerBlockerResponse;
import com.visionmapping.dto.response.ReviewPeriodResponse;
import com.visionmapping.dto.response.ReviewPeriodResponse.ReviewPeriodItem;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.entity.enums.InnerBlockerStatus;
import com.visionmapping.entity.enums.ReviewType;
import com.visionmapping.service.InnerBlockerService;
import com.visionmapping.service.ReviewPeriodService;
import com.visionmapping.service.ReviewService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.service.support.GrowthClock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V153 (BRD V153): the guided weekly review (V81) by conversation. One record
 * per week: reading it gives what the Reviews page shows, and {@code save}
 * writes the review the way the page does, through the review services.
 */
@Component
@RequiredArgsConstructor
public class McpCatalogReviewKinds implements McpCatalogContributor {

    /** The size of a review's text box (ReviewRequest). */
    private static final int TEXT_LIMIT = 3000;

    private final ReviewService reviews;
    private final ReviewPeriodService periods;
    private final InnerBlockerService innerBlockers;
    private final McpRecordTools recordTools;
    private final McpSupport support;

    @Override
    public int order() {
        return 12;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(weeklyReviewKind());
    }

    private McpCatalogKind weeklyReviewKind() {
        return McpCatalogKind.builder()
                .name("weekly_review").store("WEEKREVIEW").label("weekly review")
                .description("The guided weekly review, one per week (id is any date in it). get_record gives what was "
                        + "finished, what is stuck, late or waiting, last week's plan and the saved review; run_action save "
                        + "writes it as the Reviews page does. Archive or restore it with kind review and its review_id.")
                .key(McpCatalogKind.Key.DATE)
                .list(query -> weeks(query.includeArchived()))
                .get(day -> week(LocalDate.ofEpochDay(day)))
                .actions(actions(onRecord("save",
                        "Saves the week's review: continues its unfinished one, else changes the finished one, else starts one "
                                + "(unfinished unless finish is true). Finished, stuck and late work are filled in from the plan. "
                                + "Only what is sent changes.",
                        inputs(), List.of(),
                        "Undo with undo_change: the change to the review is in list_my_changes.",
                        (day, in) -> save(LocalDate.ofEpochDay(day), in))))
                .build();
    }

    /** The fields of add_review a weekly review has, and the guided review's own. */
    private static Map<String, Object> inputs() {
        Map<String, Object> inputs = new LinkedHashMap<>(McpRecordTools.reviewFields(true));
        List.of("review_type", "review_date", "week_start", "completed_tasks", "delayed_tasks", "blocked_tasks", "draft",
                "dream_decisions").forEach(inputs::remove);
        inputs.put("moved", arrayProp("Codes of the finished work that counts; left out, a new review takes all of it.",
                McpArgs.MAX_LIST, Map.of("type", "string")));
        inputs.put("extra_moved", prop("string", "Anything else that moved, one line each; \"\" clears it."));
        inputs.put("in_the_way", prop("string", "What else is in the way, one line each; \"\" clears it."));
        inputs.put("finish", prop("boolean", "true finishes the review; false keeps it unfinished."));
        return inputs;
    }

    // -------------------------------------------------------------------- read

    private List<Map<String, Object>> weeks(boolean includeArchived) {
        return reviews.listReviews(includeArchived ? ArchiveFilter.INCLUDE_ARCHIVED : ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(review -> review.reviewType() == ReviewType.WEEKLY)
                .sorted(Comparator.comparing(McpCatalogReviewKinds::weekOf).thenComparing(ReviewResponse::reviewDate).reversed())
                .map(review -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("week_start", weekOf(review).toString());
                    row.put("review_id", review.id());
                    row.put("status", review.draft() ? "unfinished" : "finished");
                    row.put("top_items", review.topItems());
                    row.put("next_week_focus", review.nextWeekFocus());
                    row.put("archived", review.archived());
                    return row;
                })
                .toList();
    }

    private Map<String, Object> week(LocalDate date) {
        ReviewPeriodResponse period = periods.period(ReviewType.WEEKLY, date);
        ReviewResponse review = reviewOf(period.start());
        boolean sundayOpen = support.today().isAfter(period.start().plusDays(5));
        Map<String, Object> week = new LinkedHashMap<>();
        week.put("week_start", period.start().toString());
        week.put("week_end", period.end().toString());
        week.put("status", review == null ? "none" : review.draft() ? "unfinished" : "finished");
        week.put("finished_this_week", period.completed());
        week.put("stuck", period.stuck());
        week.put("late", period.overdue());
        week.put("waiting_for_reply", period.waitingRequests());
        week.put("last_week", period.previous());
        week.put("review", review);
        week.put("verse_and_focus_open", sundayOpen);
        week.put("inner_blockers", innerBlockers
                .page(InnerBlockerStatus.ACTIVE, false, null, true, date, PageRequest.of(0, 20)).content().stream()
                .map(McpCatalogReviewKinds::blocker).toList());
        week.put("still_empty", stillEmpty(review, sundayOpen));
        return week;
    }

    private static Map<String, Object> blocker(InnerBlockerResponse blocker) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", blocker.id());
        row.put("blocker", blocker.blocker());
        row.put("practice", blocker.practice());
        return row;
    }

    private static List<String> stillEmpty(@Nullable ReviewResponse review, boolean sundayOpen) {
        List<String> empty = new ArrayList<>();
        if (review == null || isBlank(review.lessonsLearned())) {
            empty.add("lessons_learned");
        }
        if (review == null || isBlank(review.nextActions())) {
            empty.add("next_actions");
        }
        if (review == null || review.topItems().isEmpty()) {
            empty.add("top_items");
        }
        if (review == null || review.diligenceScorePercent() == null) {
            empty.add("diligence (optional)");
        }
        if (sundayOpen && (review == null || isBlank(review.nextWeekFocus()))) {
            empty.add("next_week_focus (optional)");
        }
        return empty;
    }

    /** The week's unfinished review, else its latest finished one. */
    @Nullable
    private ReviewResponse reviewOf(LocalDate weekStart) {
        return reviews.listReviews(ArchiveFilter.ACTIVE_ONLY).stream()
                .filter(review -> review.reviewType() == ReviewType.WEEKLY && weekOf(review).equals(weekStart))
                .max(Comparator.comparing(ReviewResponse::draft).thenComparing(ReviewResponse::reviewDate)
                        .thenComparing(ReviewResponse::id))
                .orElse(null);
    }

    private static LocalDate weekOf(ReviewResponse review) {
        return review.weekStart() != null ? review.weekStart() : GrowthClock.weekStart(review.reviewDate().toLocalDate());
    }

    // -------------------------------------------------------------------- save

    /**
     * FR-153-05 to 10: the same text as the page writes (weeklyReviewModel.requestFrom).
     * While the review is new or unfinished the plan's lines are taken as they are
     * today; a finished review keeps what it said unless new lines are sent.
     */
    private Object save(LocalDate date, JsonNode in) {
        ReviewPeriodResponse period = periods.period(ReviewType.WEEKLY, date);
        ReviewResponse existing = reviewOf(period.start());
        Boolean finish = optionalBoolean(in, "finish");
        boolean live = existing == null || existing.draft() || Boolean.FALSE.equals(finish);

        Map<String, Object> changes = recordTools.reviewChanges(in);
        changes.put("weekStart", period.start());
        if (existing == null) {
            changes.put("reviewType", ReviewType.WEEKLY);
            changes.put("draft", !Boolean.TRUE.equals(finish));
        } else if (finish != null) {
            changes.put("draft", !finish);
        }
        if (live || in.has("moved") || in.has("extra_moved")) {
            changes.put("completedTasks", completed(period, existing, in));
        }
        if (live) {
            changes.put("blockedTasks", blocked(period, existing, in));
            changes.put("delayedTasks", fitted(period.overdue().stream().map(ReviewPeriodItem::line).toList()));
        } else if (in.has("in_the_way")) {
            changes.put("blockedTasks", text(lines(in.path("in_the_way").asString(""))));
        }

        ReviewResponse saved;
        if (existing == null) {
            saved = reviews.createReview(support.valid(support.merge().merge(Map.of(), ReviewRequest.class, changes)));
            support.recordAdded("add_review", McpKind.REVIEW, saved);
        } else {
            saved = (ReviewResponse) support.edit("update_review", McpKind.REVIEW, existing, changes, null).after();
        }
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("week_start", period.start().toString());
        answer.put("review_id", saved.id());
        answer.put("status", saved.draft() ? "unfinished" : "finished");
        answer.put("review", saved);
        return answer;
    }

    private @Nullable String completed(ReviewPeriodResponse period, @Nullable ReviewResponse existing, JsonNode in) {
        List<String> planLines = period.completed().stream().map(ReviewPeriodItem::line).toList();
        List<String> saved = lines(existing == null ? null : existing.completedTasks());
        List<String> result = new ArrayList<>();
        if (in.has("moved")) {
            if (!in.get("moved").isArray()) {
                throw new McpToolException("moved must be a list of codes, such as [\"T-012\"].");
            }
            Set<String> codes = new LinkedHashSet<>();
            in.path("moved").forEach(code -> codes.add(code.asString("").strip().toUpperCase(java.util.Locale.ROOT)));
            Set<String> unknown = new LinkedHashSet<>(codes);
            period.completed().forEach(item -> {
                if (codes.contains(item.code())) {
                    result.add(item.line());
                    unknown.remove(item.code());
                }
            });
            if (!unknown.isEmpty()) {
                throw new McpToolException("Not finished in this week: " + String.join(", ", unknown)
                        + ". Put other work in extra_moved.");
            }
        } else {
            planLines.stream().filter(line -> existing == null || saved.contains(line)).forEach(result::add);
        }
        result.addAll(in.has("extra_moved") ? lines(in.path("extra_moved").asString(""))
                : saved.stream().filter(line -> !planLines.contains(line)).toList());
        return text(result);
    }

    private @Nullable String blocked(ReviewPeriodResponse period, @Nullable ReviewResponse existing, JsonNode in) {
        List<String> planLines = period.stuck().stream()
                .map(item -> item.reason() == null ? item.line() : item.line() + ": " + item.reason()).toList();
        List<String> result = new ArrayList<>(planLines);
        result.addAll(in.has("in_the_way") ? lines(in.path("in_the_way").asString(""))
                : lines(existing == null ? null : existing.blockedTasks()).stream().filter(line -> !planLines.contains(line)).toList());
        return text(result);
    }

    private static List<String> lines(@Nullable String text) {
        return text == null ? List.of() : text.lines().map(String::strip).filter(line -> !line.isEmpty()).toList();
    }

    private static @Nullable String text(List<String> lines) {
        return lines.isEmpty() ? null : String.join("\n", lines);
    }

    /** The plan's late work has no box to shorten, so a very long list keeps the whole lines that fit. */
    private static @Nullable String fitted(List<String> lines) {
        List<String> kept = new ArrayList<>();
        int length = -1;
        for (String line : lines) {
            length += line.length() + 1;
            if (length > TEXT_LIMIT) {
                break;
            }
            kept.add(line);
        }
        return text(kept);
    }

    private static boolean isBlank(@Nullable String value) {
        return value == null || value.isBlank();
    }
}
