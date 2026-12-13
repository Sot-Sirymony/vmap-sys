package com.visionmapping.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;

/** V55 (FR-55-14): the day's Focus, up to three steps or tasks in the user's order. An empty list clears it. */
public record DailyFocusRequest(@NotNull @Size(max = 3) List<@Valid @NotNull Ref> items) {

    public DailyFocusRequest {
        items = items == null ? null : List.copyOf(items);
    }

    public record Ref(@NotNull @Pattern(regexp = "STEP|TASK") String kind, @NotNull @Positive Long id) {
    }
}
