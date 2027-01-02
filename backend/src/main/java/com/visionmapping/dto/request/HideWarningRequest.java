package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.EarlyWarningKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** V134 (FR-134-31): figures is the fingerprint the warning came with; hidden false shows it again. */
public record HideWarningRequest(@NotNull EarlyWarningKind kind, @NotBlank @Size(max = 64) String figures, boolean hidden) {
}
