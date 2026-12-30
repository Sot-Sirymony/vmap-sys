package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** V140: a new YouVersion app key. It is encrypted on save and never sent back. */
public record BibleKeyRequest(@NotBlank @Size(min = 20, max = 300) String appKey) {
}
