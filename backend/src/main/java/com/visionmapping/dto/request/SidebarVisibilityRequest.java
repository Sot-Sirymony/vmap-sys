package com.visionmapping.dto.request;

import com.visionmapping.util.StrictBooleanDeserializer;
import jakarta.validation.constraints.NotNull;
import tools.jackson.databind.annotation.JsonDeserialize;

/** V126 (FR-126-10): show or hide the sidebar. */
public record SidebarVisibilityRequest(@NotNull @JsonDeserialize(using = StrictBooleanDeserializer.class) Boolean hidden) {
}
