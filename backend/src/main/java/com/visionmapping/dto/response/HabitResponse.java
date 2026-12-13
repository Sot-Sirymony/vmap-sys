package com.visionmapping.dto.response;

public record HabitResponse(
        Long id,
        String name,
        boolean checkedOnDate,
        int currentStreak,
        boolean archived,
        // V52 (FR-52-15): the seven days ending on the date, oldest first: kept or not.
        java.util.List<Boolean> lastSevenDays
) {

    public HabitResponse {
        lastSevenDays = com.visionmapping.util.Copies.list(lastSevenDays);
    }
}
