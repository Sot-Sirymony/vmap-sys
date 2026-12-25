package com.visionmapping.dto.response;

/**
 * V102.1 (FR-102.1-03): what one press changed. The numbers are the records
 * under it that leave or return to view with it; {@code hiddenBy} is set when
 * it is still out of view because of a record above.
 */
public record VisibilityResponse(boolean hidden, HiddenByResponse hiddenBy, long dreams, long goals, long steps, long tasks) {
}
