package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * V38 (D-38-1, D-38-2): a helper to create or edit. {@code partnerId} links a
 * person or organization to an existing partner; {@code alsoAddAsPartner}
 * creates that partner in the same step when none is chosen. V38.2:
 * {@code referenceCode} is an optional code of the user's own, such as U01.
 */
public record HelperRequest(
        @NotNull ObstacleType category,
        @NotNull HelperKind kind,
        @NotBlank @Size(max = 220) String name,
        @Size(max = 2000) String details,
        @Size(max = 500) @Pattern(regexp = "^$|^https?://\\S+$", message = "Use a web link that starts with http:// or https://.")
        String linkUrl,
        Long partnerId,
        Boolean alsoAddAsPartner,
        @Size(max = 40) String referenceCode
) {
}
