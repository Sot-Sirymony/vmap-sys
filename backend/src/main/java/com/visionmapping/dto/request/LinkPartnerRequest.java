package com.visionmapping.dto.request;

import jakarta.validation.constraints.Positive;

/** V48 (FR-48-08): the partner to link a helper to, or none to make one from the helper. */
public record LinkPartnerRequest(@Positive Long partnerId) {
}
