package com.visionmapping.dto.response;

import java.time.LocalDate;
import java.util.List;

/**
 * V81 (FR-81-02, D-81-2): what the plan says about a weekly or monthly review's
 * period, so the review starts from what happened instead of being typed.
 * {@code start} and {@code end} are both inside the period.
 */
public record ReviewPeriodResponse(
        String reviewType,
        LocalDate start,
        LocalDate end,
        // Tasks and steps completed in the period.
        List<ReviewPeriodItem> completed,
        // Open work that is Blocked or held up by an open obstacle, today.
        List<ReviewPeriodItem> stuck,
        // Open tasks due before today that are not already in stuck.
        List<ReviewPeriodItem> overdue,
        // Requests sent and waiting for a reply, today.
        List<ReviewWaitingRequest> waitingRequests,
        // Monthly only (FR-81-19): partners and resources the plan shows are needed. Empty for a weekly review.
        List<ReviewMissingItem> missing,
        // V108 (FR-108-09), weekly only: last week's finished review, with its top three and next actions as they are now.
        ReviewResponse previous
) {
    public ReviewPeriodResponse {
        completed = com.visionmapping.util.Copies.list(completed);
        stuck = com.visionmapping.util.Copies.list(stuck);
        overdue = com.visionmapping.util.Copies.list(overdue);
        waitingRequests = com.visionmapping.util.Copies.list(waitingRequests);
        missing = com.visionmapping.util.Copies.list(missing);
    }

    /** The same period with its overdue tasks; a task already in {@code stuck} is left out. */
    public ReviewPeriodResponse withOverdue(List<ReviewPeriodItem> candidates) {
        java.util.Set<String> inStuck = new java.util.HashSet<>();
        stuck.forEach(item -> inStuck.add(item.kind() + ":" + item.id()));
        List<ReviewPeriodItem> rest = candidates.stream().filter(item -> !inStuck.contains(item.kind() + ":" + item.id())).toList();
        return new ReviewPeriodResponse(reviewType, start, end, completed, stuck, rest, waitingRequests, missing, previous);
    }

    /**
     * A task or step. {@code line} is the text saved in the review when the item is
     * ticked (FR-81-04), for example "T-004 Search PubMed". {@code reason} is the
     * blocker reason or the obstacle's title; {@code obstacleId} is set when an open
     * obstacle holds the item up.
     */
    public record ReviewPeriodItem(String kind, Long id, String code, String title, String status, LocalDate dueDate,
            String reason, Long obstacleId, String line, String nextStep, String nextStepHelperName) {

        /** V80 (FR-81-10): the obstacle's next step in words, and the helper it is about. */
        public ReviewPeriodItem withNextStep(String step, String helperName) {
            return new ReviewPeriodItem(kind, id, code, title, status, dueDate, reason, obstacleId, line, step, helperName);
        }
    }

    /** A sent request; {@code followUpDue} when its follow-up date is today or past. */
    public record ReviewWaitingRequest(Long id, String subject, Long partnerId, String partnerName, String status,
            LocalDate followUpDate, boolean followUpDue) {
    }

    /**
     * FR-81-19: something the plan shows is needed and has no source yet. {@code kind}
     * is GAP (an important gap of a dream with no plan to cover it) or OBSTACLE (an
     * open obstacle with no helper). {@code dreamId} is the gap's dream; for an
     * obstacle it is set only when the obstacle names its dream.
     */
    public record ReviewMissingItem(String kind, Long id, String title, Long dreamId, String dreamTitle) {
    }
}
