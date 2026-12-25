package com.visionmapping.repository;

import org.jspecify.annotations.Nullable;

/** V98 (FR-98-21): the four columns Search shows of a record, read without loading the record. */
public record SearchHit(Long id, @Nullable String code, String title, @Nullable String parentTitle) {
}
