package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** V40 (GA-FR-10): what the participant did with one suggestion card. Counted, never stored as text. */
public record GetHelpOutcomeRequest(
        @NotNull @Pattern(regexp = "DESCRIBE|MATCH|REQUEST_MESSAGE|REQUEST_TASK|FOLLOW_UP") String mode,
        @NotNull @Pattern(regexp = "USED|EDITED|DISMISSED") String outcome,
        @NotBlank @Size(max = 64) String flowKey) {
}
