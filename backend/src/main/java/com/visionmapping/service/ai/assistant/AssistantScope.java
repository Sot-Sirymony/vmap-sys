package com.visionmapping.service.ai.assistant;

import com.visionmapping.util.Copies;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V84: where a message to the Assistant was sent from. mode is CHAT, PAGE
 * (FR-84-20) or REVIEW (FR-84-13); page is the app page; formFields the fields
 * of the form on screen fill_form may fill; reviewWeek the Monday of the week
 * under review. COACH is a message sent with "Work with my plan" turned off: no
 * tools for it.
 */
public record AssistantScope(String mode, @Nullable String page, List<String> formFields, @Nullable String reviewWeek) {

    public static final AssistantScope CHAT = new AssistantScope(AssistantToolLoop.MODE_CHAT, null, List.of(), null);

    /** The person turned "Work with my plan" off for this message. */
    public static final AssistantScope COACH = new AssistantScope("COACH", null, List.of(), null);

    /** FR-84-14: the weekly review's fields, as the review form names them. */
    public static final List<String> REVIEW_FIELDS = List.of("moved", "stuck", "learned", "nextActions", "top3", "summary");

    public AssistantScope {
        formFields = Copies.list(formFields);
    }

    public static AssistantScope page(String page, List<String> formFields) {
        return new AssistantScope(AssistantToolLoop.MODE_PAGE, page, formFields == null ? List.of() : formFields, null);
    }

    public static AssistantScope review(String weekStart) {
        return new AssistantScope(AssistantToolLoop.MODE_REVIEW, "REVIEWS", REVIEW_FIELDS, weekStart);
    }

    /** True when the person turned "Work with my plan" off for this message. */
    public boolean toolsOff() {
        return COACH.mode().equals(mode);
    }
}
