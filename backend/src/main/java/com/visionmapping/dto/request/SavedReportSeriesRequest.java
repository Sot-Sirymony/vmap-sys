package com.visionmapping.dto.request;

import jakarta.validation.constraints.Positive;

/** V51 R-01, Q-51-2: move a report to another series on the same scope, or (null) start a new series with it. */
public record SavedReportSeriesRequest(@Positive Long seriesId) {
}
