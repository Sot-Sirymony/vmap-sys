package com.visionmapping.service.behaviour;

import com.visionmapping.entity.enums.BehaviourResult;
import com.visionmapping.service.behaviour.BehaviourNumbers.Running;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;

/**
 * V92 (D-92-8, FR-92-27 to FR-92-31): the in-house comparison. Plain
 * statistics, no library and no outside service: how far, on average, a
 * block's numbers are from the profile's averages, measured in the profile's
 * own spreads.
 *
 * <p>The limits are starting values. Phase 4 measures wrong warnings and people
 * noticed with real volunteers and may change them (D-92-6).
 */
public final class BehaviourCompare {

    /** FR-92-27: learning needs at least 10 blocks ... */
    public static final int READY_BLOCKS = 10;
    /** ... on at least 3 different days. */
    public static final int READY_DAYS = 3;
    /** FR-92-29, BR-92-5: only three unusual typing blocks in a row raise a warning. */
    public static final int WARNING_STREAK = 3;
    /** Below this average distance a block is usual. */
    static final double USUAL_BELOW = 1.5;
    /** From this average distance a block is unusual; between the two it is unsure. */
    static final double UNUSUAL_FROM = 2.5;
    /** FR-92-29: mouse movement this close to usual turns an unusual typing block into unsure. */
    static final double MOUSE_CALMS_BELOW = 1.0;
    /** Mouse numbers count only once the profile has this many of them. */
    static final int MOUSE_READY = 5;
    /** The smallest spread used, as a share of the average, so a very steady typist is not flagged for a tiny change. */
    static final double SPREAD_FLOOR_SHARE = 0.1;
    /** And never below this, in the number's own unit. */
    static final double SPREAD_FLOOR = 0.01;

    private BehaviourCompare() {
    }

    /**
     * FR-92-29 to FR-92-31: usual, unsure or unusual. Missing or damaged numbers
     * are never unusual: with no typing numbers to compare, the answer is unsure.
     */
    public static BehaviourResult compare(Map<String, Running> profile, Map<String, Double> block) {
        OptionalDouble typing = distance(profile, block, BehaviourNumbers.TYPING, READY_BLOCKS);
        if (typing.isEmpty()) {
            return BehaviourResult.UNSURE;
        }
        double value = typing.getAsDouble();
        if (value < USUAL_BELOW) {
            return BehaviourResult.USUAL;
        }
        if (value < UNUSUAL_FROM) {
            return BehaviourResult.UNSURE;
        }
        // Mouse movement can only make it milder, never raise a warning by itself.
        OptionalDouble mouse = distance(profile, block, BehaviourNumbers.MOUSE, MOUSE_READY);
        if (mouse.isPresent() && mouse.getAsDouble() < MOUSE_CALMS_BELOW) {
            return BehaviourResult.UNSURE;
        }
        return BehaviourResult.UNUSUAL;
    }

    /** The average distance over the numbers both have, or empty when there are none. */
    static OptionalDouble distance(Map<String, Running> profile, Map<String, Double> block, List<String> names,
                                   long fewestValues) {
        double total = 0;
        int counted = 0;
        for (String name : names) {
            Running usual = profile.get(name);
            Double value = block.get(name);
            if (usual == null || value == null || !Double.isFinite(value) || usual.count() < fewestValues) {
                continue;
            }
            double spread = Math.max(usual.spread(), Math.max(Math.abs(usual.mean()) * SPREAD_FLOOR_SHARE, SPREAD_FLOOR));
            total += Math.abs(value - usual.mean()) / spread;
            counted++;
        }
        return counted == 0 ? OptionalDouble.empty() : OptionalDouble.of(total / counted);
    }
}
