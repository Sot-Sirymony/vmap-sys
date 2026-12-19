package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.ConnectorMode;
import jakarta.validation.constraints.NotNull;

/** V72 (Q-72-04): turn the Claude connector off, on for the pilot, or on for everyone. */
public record ConnectorModeRequest(@NotNull ConnectorMode mode) {
}
