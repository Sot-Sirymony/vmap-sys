package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.HelpStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** V38 (D-38-3): one helper on an obstacle. A missing help status means To ask. */
public record ObstacleHelperLinkRequest(
        @NotNull @Positive Long helperId,
        HelpStatus helpStatus,
        @Size(max = 500) String note
) {
}
