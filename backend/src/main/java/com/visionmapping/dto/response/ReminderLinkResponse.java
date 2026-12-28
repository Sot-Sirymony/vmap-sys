package com.visionmapping.dto.response;

import java.time.LocalDate;
import org.jspecify.annotations.Nullable;

/**
 * V87 (FR-87-12 to FR-87-15, NFR-87-03): what the small page behind a
 * reminder's link shows: the item's title and the result, never more of the plan.
 *
 * @param state     READY to press; DONE or UNDONE after a press; otherwise why the link no longer works
 * @param reason    the app's own sentence when it refused the change (REFUSED)
 * @param openPath  the item's record in the app
 * @param kind      V118 (FR-118-27): MORNING, EVENING or REPORT, what "Only this kind" is about; null when it is not offered
 * @param choice    what was chosen: ALL, KIND or PAUSE
 * @param pausedUntil the day the reminders start again after PAUSE
 * @param pastStepDate true when a moved task is now after its step's date
 */
public record ReminderLinkResponse(State state, @Nullable String action, @Nullable String title, @Nullable String reason,
        @Nullable String openPath, boolean pastStepDate, boolean canUndo, String language,
        @Nullable String kind, @Nullable String choice, @Nullable LocalDate pausedUntil) {

    public enum State {
        READY, DONE, UNDONE, REFUSED,
        UNKNOWN, EXPIRED, USED, ITEM_DONE, ITEM_MOVED, ITEM_GONE, REMINDERS_OFF, TOO_LATE_TO_UNDO
    }

    /** An answer without an item: the page only says the state. */
    public static ReminderLinkResponse of(State state, String language) {
        return new ReminderLinkResponse(state, null, null, null, null, false, false, language, null, null, null);
    }
}
