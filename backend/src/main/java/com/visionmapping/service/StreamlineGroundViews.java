package com.visionmapping.service;

import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.entity.StreamlineBelief;
import com.visionmapping.entity.StreamlineOption;
import com.visionmapping.entity.StreamlinePart;
import com.visionmapping.entity.StreamlineReview;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.repository.StreamlineBeliefRepository;
import com.visionmapping.repository.StreamlineOptionRepository;
import com.visionmapping.repository.StreamlinePartRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V82 (FR-82-01 to FR-82-07): reads a review's Boil it down stage for the review
 * response, the coach view and the Done check. Changes nothing.
 */
@Component
@RequiredArgsConstructor
public class StreamlineGroundViews {

    /** FR-82-07: what Done needs. */
    static final int MIN_BELIEFS = 3;
    static final int MIN_OPTIONS = 1;

    private final StreamlineBeliefRepository beliefs;
    private final StreamlinePartRepository parts;
    private final StreamlineOptionRepository options;

    /** The stage, or null for a review started before V82. */
    public StreamlineResponses.@Nullable Ground view(StreamlineReview review) {
        if (review.getGroundState() == null) {
            return null;
        }
        List<StreamlineBelief> activeBeliefs = activeBeliefs(review);
        List<StreamlinePart> activeParts = parts.findByReview_IdOrderBySortOrderAscIdAsc(review.getId()).stream()
                .filter(part -> !part.isArchived()).toList();
        List<StreamlineOption> activeOptions = activeOptions(review);
        BigDecimal total = activeParts.stream().map(StreamlinePart::getCost).filter(java.util.Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal usual = review.getUsualCost();
        BigDecimal gap = usual == null ? null : usual.subtract(total);
        Integer share = usual == null || usual.signum() == 0 || activeParts.isEmpty() ? null
                : total.multiply(BigDecimal.valueOf(100)).divide(usual, 0, RoundingMode.HALF_UP).intValueExact();
        return new StreamlineResponses.Ground(review.getGroundState(), review.getGroundReason(), review.getRealGoal(), usual,
                review.getCostUnit(), activeBeliefs.stream().map(StreamlineGroundViews::belief).toList(),
                activeParts.stream().map(part -> new StreamlineResponses.Part(part.getId(), part.getName(), part.getCost())).toList(),
                activeOptions.stream().map(StreamlineGroundViews::option).toList(),
                activeParts.isEmpty() ? null : total, activeParts.isEmpty() ? null : gap, share,
                missing(review, activeBeliefs, activeOptions));
    }

    /** V46 FR-46-04 with V82: no belief, part or new answer was ever added. */
    public boolean untouched(StreamlineReview review) {
        return review.getGroundState() == null || (beliefs.findByReview_IdOrderBySortOrderAscIdAsc(review.getId()).isEmpty()
                && parts.findByReview_IdOrderBySortOrderAscIdAsc(review.getId()).isEmpty()
                && options.findByReview_IdOrderBySortOrderAscIdAsc(review.getId()).isEmpty());
    }

    List<StreamlineBelief> activeBeliefs(StreamlineReview review) {
        return beliefs.findByReview_IdOrderBySortOrderAscIdAsc(review.getId()).stream().filter(belief -> !belief.isArchived()).toList();
    }

    List<StreamlineOption> activeOptions(StreamlineReview review) {
        return options.findByReview_IdOrderBySortOrderAscIdAsc(review.getId()).stream().filter(option -> !option.isArchived()).toList();
    }

    /** FR-82-07: a real goal, at least 3 beliefs each with a mark, and at least one new answer. */
    static List<String> missing(StreamlineReview review, List<StreamlineBelief> activeBeliefs, List<StreamlineOption> activeOptions) {
        List<String> missing = new ArrayList<>();
        if (review.getRealGoal() == null || review.getRealGoal().isBlank()) {
            missing.add("the real goal");
        }
        if (activeBeliefs.size() < MIN_BELIEFS) {
            missing.add("at least " + MIN_BELIEFS + " beliefs");
        }
        if (activeBeliefs.stream().anyMatch(belief -> belief.getBasis() == null)) {
            missing.add("a mark on every belief");
        }
        if (activeOptions.size() < MIN_OPTIONS) {
            missing.add("at least one new answer");
        }
        return missing;
    }

    private static StreamlineResponses.Belief belief(StreamlineBelief belief) {
        return new StreamlineResponses.Belief(belief.getId(), belief.getText(), belief.getBasis(), belief.isLimit(),
                belief.getLimitSource(), belief.getOwnerName(), belief.isOwnerUnnamed(),
                belief.getItem() == null ? null : belief.getItem().getId(), belief.getItem() == null ? null : belief.getItem().code());
    }

    private static StreamlineResponses.Option option(StreamlineOption option) {
        TaskItem task = option.getTestTask();
        VisionStep step = option.getTestStep();
        return new StreamlineResponses.Option(option.getId(), option.getText(), option.isNobodyUses(),
                task == null ? null : task.getId(), step == null ? null : step.getId(),
                task != null ? task.getCode() : step != null ? step.getCode() : null,
                task != null ? task.getStatus() : step != null ? step.getStatus() : null,
                task != null ? task.getDueDate() : step != null ? step.getTargetDate() : null);
    }
}
