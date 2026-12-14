package com.visionmapping.util;

import java.util.Map;

/**
 * V53 (FR-53-01, FR-53-20): Build my plan has six stages. Drafts saved before
 * V53 name one of the old eight; each old name maps to the stage that now
 * holds its content, so an old draft opens where its content is.
 * V57 (D-57-1, FR-57-01): Inner blockers is a step of its own again (seven
 * steps), so INNER is kept as it is.
 */
public final class PlanStages {

    /** Every stage name a draft may be saved with: the seven of V57 and the old ones. */
    public static final String PATTERN = "DREAM|GOALS|STEPS|TASKS|WHEN|REVIEW|CLARIFY|INNER|HELPERS|DATES|SCHEDULE";

    private static final Map<String, String> OLD = Map.of(
            "CLARIFY", "DREAM",
            "HELPERS", "STEPS",
            "DATES", "WHEN",
            "SCHEDULE", "WHEN");

    private PlanStages() {
    }

    /** The V53 stage for a saved stage name; a name V53 uses is kept, an unknown one opens Your dream. */
    public static String current(String stage) {
        if (stage == null) {
            return "DREAM";
        }
        String mapped = OLD.get(stage);
        if (mapped != null) {
            return mapped;
        }
        return stage.matches("GOALS|STEPS|TASKS|WHEN|REVIEW|DREAM|INNER") ? stage : "DREAM";
    }
}
