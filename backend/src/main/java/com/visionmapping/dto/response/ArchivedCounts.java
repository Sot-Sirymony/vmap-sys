package com.visionmapping.dto.response;

/** V102 (FR-102-05): how many records of each kind. */
public record ArchivedCounts(long visionAreas, long dreams, long goals, long steps, long tasks, long partners) {

    public long total() {
        return visionAreas + dreams + goals + steps + tasks + partners;
    }
}
