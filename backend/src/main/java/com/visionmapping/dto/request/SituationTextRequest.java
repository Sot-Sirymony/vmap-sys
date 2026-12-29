package com.visionmapping.dto.request;

import com.visionmapping.service.situation.ResumeText;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** V134 (FR-134-09): a pasted resume or cover letter. */
public record SituationTextRequest(@NotBlank @Size(max = ResumeText.MAX_PASTED) String text) {
}
