package com.visionmapping.repository;

import java.time.LocalDate;

/** V130 (FR-130-05): the latest date among one parent's children. */
public record LatestDate(Long parentId, LocalDate latest) {
}
