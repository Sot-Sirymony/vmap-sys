package com.visionmapping.service.change;

import com.visionmapping.entity.enums.RecordKind;
import com.visionmapping.util.Copies;
import java.util.Map;
import java.util.Objects;

/**
 * V103: what one record looked like before and after a change. A {@code parent}
 * is a step or goal the server changed with it.
 */
public record RecordState(RecordKind kind, Long id, boolean parent, Map<String, String> before, Map<String, String> after) {

    /** What a person can change. Progress of a step or goal is derived, so it is not compared. */
    private static final String[] COMPARED = {"status", "priority", "severity", "date", "blockerReason", "rootCause", "archived"};

    public RecordState {
        before = Copies.map(before);
        after = Copies.map(after);
    }

    /** Whether the record is still as the change left it. */
    public boolean stillAs(Map<String, String> now) {
        for (String key : COMPARED) {
            if (!Objects.equals(after.get(key), now.get(key))) {
                return false;
            }
        }
        return kind != RecordKind.TASK || Objects.equals(after.get("progress"), now.get("progress"));
    }
}
