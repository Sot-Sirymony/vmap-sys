package com.visionmapping.dto.request;

/**
 * V76 (FR-76-32, FR-76-33, FR-76-38): what to propose for the draft's dates.
 * FILL gives the items without a date one; FIX also moves the dates that break
 * a rule; SPREAD moves new work out of weeks that are too full; MORE_TIME
 * finds a later date for the dream that makes every week fit.
 */
public record PlanFillDatesRequest(Mode mode) {

    public enum Mode { FILL, FIX, SPREAD, MORE_TIME }

    public Mode modeOrDefault() {
        return mode == null ? Mode.FILL : mode;
    }
}
