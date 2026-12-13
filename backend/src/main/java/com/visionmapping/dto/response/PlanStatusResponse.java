package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.lang.Nullable;

/**
 * FR-73: where one dream stands in the guided plan. V54 (FR-54-10): each row
 * also has its group, a state and the numbers and missing items the page needs
 * to write its sentences in the user's language; {@code label} and
 * {@code detail} stay one release for older callers (NFR-54-05).
 */
public record PlanStatusResponse(Long dreamId, List<Stage> stages, boolean planReady,
                                 int coreDone, int coreTotal, int extrasDone, int extrasTotal,
                                 List<PlanItem> reachedGoals) {

    public PlanStatusResponse {
        stages = Copies.list(stages);
        reachedGoals = Copies.list(reachedGoals);
    }

    /** Core rows decide planReady; extras make the plan stronger and never hold it back (FR-54-04). */
    public static final String CORE = "CORE";
    public static final String EXTRA = "EXTRA";

    /** DONE by what is in the plan, TODO, or NOTHING_NEEDED by the user's choice (FR-54-09). */
    public static final String DONE = "DONE";
    public static final String TODO = "TODO";
    public static final String NOTHING_NEEDED = "NOTHING_NEEDED";

    public record Stage(String key, String label, boolean done, String detail,
                        String group, String state, Map<String, Long> numbers, List<PlanItem> missing,
                        @Nullable String nothingNeededNote, @Nullable LocalDate nothingNeededOn) {

        public Stage {
            numbers = Copies.map(numbers);
            missing = Copies.list(missing);
        }
    }

    /** A goal or step named on the checklist: up to 10 missing per row (FR-54-07), or a goal reached (FR-54-15). */
    public record PlanItem(Long id, @Nullable String code, String title, @Nullable Long goalId, @Nullable LocalDate date) {
    }

    /** V54 (FR-54-02): one dream in the switcher. */
    public record Summary(Long dreamId, String title, int coreDone, int coreTotal, boolean planReady,
                          @Nullable java.time.Instant updatedAt) {
    }
}
