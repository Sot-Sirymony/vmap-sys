package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;

/**
 * V56 (FR-56-17): how clear each part of a dream is, from the rule-based
 * check R-02 also uses. hint is a key the client turns into a hint and an
 * example in the user's language; it is empty for a clear part.
 */
public record DreamClarityResponse(Long dreamId, int clearCount, int partCount, List<Part> parts) {

    public DreamClarityResponse {
        parts = Copies.list(parts);
    }

    /** One part: TITLE, WHY_IMPORTANT, SUCCESS_DEFINITION, TARGET_DATE or PRIORITY. */
    public record Part(String part, String state, String hint) {
    }
}
