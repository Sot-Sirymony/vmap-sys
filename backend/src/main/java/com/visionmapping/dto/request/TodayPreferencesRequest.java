package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/** V55 (FR-55-12, FR-55-13): Customise Today. V71 (FR-71-03) adds DAILY_LOG, the Daily Log card. */
public record TodayPreferencesRequest(
        @NotNull @Size(max = 6) List<@NotNull @Pattern(regexp = "CHECK_IN|HABITS|ALSO_TODAY|WEEK|WHY|DAILY_LOG") String> hiddenBlocks,
        boolean startOnToday
) {

    public TodayPreferencesRequest {
        hiddenBlocks = hiddenBlocks == null ? null : List.copyOf(hiddenBlocks);
    }
}
