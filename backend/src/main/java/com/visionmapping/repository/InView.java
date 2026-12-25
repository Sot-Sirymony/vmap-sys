package com.visionmapping.repository;

/**
 * V102.1 (BR-102.1-3) for queries: the same rule as
 * {@code HideableEntity#isInView}, for a task named {@code t} and a step named
 * {@code s} in the query.
 */
final class InView {

    static final String STEP = "s.hidden = false and s.goal.hidden = false and s.goal.dream.hidden = false"
            + " and s.goal.dream.visionArea.hidden = false";

    static final String TASK = "t.hidden = false and t.step.hidden = false and t.step.goal.hidden = false"
            + " and t.step.goal.dream.hidden = false and t.step.goal.dream.visionArea.hidden = false";

    static final String OWN_STEP_I = " i.hidden = false and i.goal.hidden = false and i.goal.dream.hidden = false"
            + " and i.goal.dream.visionArea.hidden = false";

    static final String OWN_TASK_I = " i.hidden = false and i.step.hidden = false and i.step.goal.hidden = false"
            + " and i.step.goal.dream.hidden = false and i.step.goal.dream.visionArea.hidden = false";

    private InView() {
    }
}
