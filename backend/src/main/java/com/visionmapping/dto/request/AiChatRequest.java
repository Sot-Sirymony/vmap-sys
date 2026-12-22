package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * conversationId left out starts a new conversation. language is en or km
 * (AI-NFR-16). page, dreamId and moduleNumber say what is on screen, so the
 * Dream Coach picks the right context (AI-FR-01).
 *
 * V11 Phase 7 (PB-FR-41 to PB-FR-50): with surface and section the message goes
 * to the plan assistant for that section of the Plan page (PLAN) or of Build my
 * plan (BUILDER), which then needs dreamId. itemRef names one item in the
 * section the participant asked about.
 *
 * V15 Phase 1 (AH-FR-01 to AH-FR-11): with assistantPage the message goes to
 * the page assistant for one area of that page. itemId is the open obstacle,
 * message or module number, and form the unsaved form, sent as data only.
 *
 * V84: with focusPage the message goes to the one Assistant, which also reads
 * that page (FR-84-20); focusItemId is the open item and formFields the fields
 * of the form on screen it may fill in (FR-84-21). With reviewWeek, the Monday
 * of a week, it is the weekly review with the assistant (FR-84-13).
 *
 * useTools false is the person's "Work with my plan" switch turned off: the
 * message goes to the coach without tools, even when the tools are on for them.
 * Left out, the tools are used whenever they are on.
 */
public record AiChatRequest(
        Long conversationId,
        @NotBlank @Size(max = 4000) String message,
        @Pattern(regexp = "en|km") String language,
        @Size(max = 200) String page,
        Long dreamId,
        Integer moduleNumber,
        @Pattern(regexp = PlanAssistantRequest.SURFACES) String surface,
        @Pattern(regexp = PlanAssistantRequest.SECTIONS) String section,
        @Size(max = 60) String itemRef,
        @Pattern(regexp = PageAssistantRequest.PAGES) String assistantPage,
        @Size(max = 40) @Pattern(regexp = PageAssistantRequest.AREA) String area,
        Long itemId,
        @Size(max = 60) Map<@Size(max = 60) String, @Size(max = 4000) String> form,
        @Pattern(regexp = FOCUS_PAGES) String focusPage,
        Long focusItemId,
        @Size(max = 30) List<@NotNull @Pattern(regexp = "[a-zA-Z][a-zA-Z0-9_]{0,39}") String> formFields,
        @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}") String reviewWeek,
        Boolean useTools) {

    /** V84 (FR-84-19): the pages the one Assistant may read, beyond the Dream Coach's own context. */
    public static final String FOCUS_PAGES = PageAssistantRequest.PAGES + "|PLAN";

    public AiChatRequest {
        form = Copies.map(form);
        formFields = Copies.list(formFields);
    }

    /** V83 and earlier: a message with no V84 fields. */
    public AiChatRequest(Long conversationId, String message, String language, String page, Long dreamId, Integer moduleNumber,
                         String surface, String section, String itemRef, String assistantPage, String area, Long itemId,
                         Map<String, String> form) {
        this(conversationId, message, language, page, dreamId, moduleNumber, surface, section, itemRef, assistantPage, area,
                itemId, form, null, null, null, null, null);
    }

    /** The page the one Assistant reads with the message, as a page assistant request; null for none or the Plan page. */
    @Nullable
    public PageAssistantRequest focusRequest() {
        return focusPage == null || "PLAN".equals(focusPage) ? null
                : new PageAssistantRequest(focusPage, "page", focusItemId, form);
    }

    /** The page assistant request this message is about, or null for the Dream Coach or plan assistant. */
    @Nullable
    public PageAssistantRequest pageRequest() {
        return assistantPage == null ? null : new PageAssistantRequest(assistantPage, area == null ? "page" : area, itemId, form);
    }
}
