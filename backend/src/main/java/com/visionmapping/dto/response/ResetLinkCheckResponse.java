package com.visionmapping.dto.response;

/** V114 (FR-114-20): whether a reset link still works, and nothing else: not whose it is, nor why it does not work. */
public record ResetLinkCheckResponse(boolean works) {
}
