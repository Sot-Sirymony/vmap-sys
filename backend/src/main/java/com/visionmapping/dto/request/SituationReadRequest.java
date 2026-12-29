package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.SituationFileKind;
import com.visionmapping.service.situation.ResumeText;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** V134 (FR-134-13): the text the person saw, shortened if they liked, and sent. */
public record SituationReadRequest(@NotNull SituationFileKind kind, @NotBlank @Size(max = ResumeText.MAX_LENGTH) String text) {
}
