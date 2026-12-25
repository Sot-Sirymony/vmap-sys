package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.ArchivedKind;

/** V102.1 (FR-102.1-10): the highest hidden record that keeps this one out of view, itself included. */
public record HiddenByResponse(ArchivedKind kind, Long id, String code, String title) {
}
