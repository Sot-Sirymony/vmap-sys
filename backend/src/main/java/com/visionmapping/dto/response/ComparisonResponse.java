package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.SituationLevel;
import com.visionmapping.util.Copies;
import java.util.List;

/** V134 (FR-134-17): what a dream asks for, beside what the person wrote. Proposals only; there is no score. */
public record ComparisonResponse(List<Line> lines) {

    public ComparisonResponse {
        lines = Copies.list(lines);
    }

    /**
     * {@code evidence} is in the person's own words; null, like {@code reason}, when nothing was found. {@code gapId} is a gap on
     * the list that the situation shows now, so that a repeated comparison can close it (FR-134-33); null for something new.
     */
    public record Line(String asks, SituationLevel level, String evidence, String reason, Long gapId) {
    }
}
