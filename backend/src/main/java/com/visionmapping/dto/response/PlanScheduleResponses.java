package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** V76 Phase 3: proposed dates and the weekly load of a Build my plan draft. Nothing here is saved. */
public final class PlanScheduleResponses {

    private PlanScheduleResponses() {
    }

    /** One date that would change. itemType: GOAL, STEP or TASK; stepKey only for a task; from is null when it had none. */
    public record DateChange(String itemType, String itemKey, String goalKey, String stepKey, String title, LocalDate from, LocalDate to) {
    }

    /** An item whose date problem no rule could fix, and why. itemType DREAM has no key. */
    public record DateNotFixed(String itemType, String itemKey, String title, String reason) {
    }

    /** dreamDate is a later date for the dream itself, a saved field, so the page asks before it is used. */
    public record DateProposal(List<DateChange> changes, List<DateNotFixed> notFixed, LocalDate dreamDate) {
        public DateProposal {
            changes = Copies.list(changes);
            notFixed = Copies.list(notFixed);
        }
    }

    /** One week, from its Monday. full: more work than the hours a week, with new work in it. */
    public record LoadWeek(LocalDate weekStart, BigDecimal saved, BigDecimal draft, boolean full) {
    }

    /** later: the hours after the last week shown. noHours and noDate: new items the weeks leave out. */
    public record PlanLoad(BigDecimal hoursPerWeek, List<LoadWeek> weeks, BigDecimal later, int noHours, int noDate) {
        public PlanLoad {
            weeks = Copies.list(weeks);
        }

        public boolean anyFull() {
            return weeks.stream().anyMatch(LoadWeek::full);
        }

        /** V134 (6.5): the weeks that ask for more than the hours a week, in saved plans too. */
        public List<LoadWeek> overHours() {
            return hoursPerWeek == null ? List.of()
                    : weeks.stream().filter(week -> week.saved().add(week.draft()).compareTo(hoursPerWeek) > 0).toList();
        }
    }
}
