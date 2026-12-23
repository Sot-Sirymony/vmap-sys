package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/** V87 (FR-87-01): onlyIfNone is for a choice made before V87, which must not replace a newer one made elsewhere. */
public record LanguageRequest(@NotNull @Pattern(regexp = "^(en|km)$", message = "Choose English or Khmer.") String language, boolean onlyIfNone) {
}
