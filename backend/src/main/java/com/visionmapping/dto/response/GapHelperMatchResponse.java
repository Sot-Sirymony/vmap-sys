package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.util.Copies;
import java.util.List;

/** V134 (FR-134-23): somebody or something of the person's own lists that fits a gap, and the words that made it fit. */
public record GapHelperMatchResponse(Long partnerId, Long helperId, String name, HelperKind kind, List<String> matchedOn) {

    public GapHelperMatchResponse {
        matchedOn = Copies.list(matchedOn);
    }
}
