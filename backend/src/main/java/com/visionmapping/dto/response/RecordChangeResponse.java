package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.RecordKind;
import com.visionmapping.util.Copies;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** V103 (FR-103-04, BR-103-2): every record is answered, saved or refused with the reason. */
public record RecordChangeResponse(List<RecordResult> results) {

    public RecordChangeResponse {
        results = Copies.list(results);
    }

    /**
     * @param record     the record as saved, or as it is now when the change was refused
     * @param related    other records the server changed with it, such as a step completed by its last task
     * @param code       why it was refused, such as CHANGED_ELSEWHERE; null when saved
     * @param reason     the same, as a sentence
     * @param current    the value the record has now, when it was changed elsewhere
     * @param suggestion the earliest date that would be accepted
     * @param warning    a note about a saved change, such as AFTER_STEP_DATE
     * @param undo       what to send back to undo this change; null when nothing changed
     */
    public record RecordResult(RecordKind kind, Long id, boolean saved, @Nullable Object record, List<RelatedRecord> related,
                         @Nullable String code, @Nullable String reason, @Nullable String current,
                         @Nullable String suggestion, @Nullable ChangeWarning warning, @Nullable String undo) {

        public RecordResult {
            related = Copies.list(related);
        }
    }

    public record RelatedRecord(RecordKind kind, Long id, Object record) {
    }

    /** A date of a task after its step's date: the step and that date. */
    public record ChangeWarning(String code, Long stepId, String date) {
    }
}
