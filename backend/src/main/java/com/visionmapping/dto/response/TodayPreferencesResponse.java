package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;

/** V55 (FR-55-12, FR-55-13): the Today blocks the user hid, and whether / opens Today. */
public record TodayPreferencesResponse(List<String> hiddenBlocks, boolean startOnToday) {

    public TodayPreferencesResponse {
        hiddenBlocks = Copies.list(hiddenBlocks);
    }
}
