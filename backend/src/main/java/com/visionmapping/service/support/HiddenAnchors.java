package com.visionmapping.service.support;

import com.visionmapping.entity.HideableEntity;
import com.visionmapping.entity.Obstacle;
import java.util.Objects;
import java.util.stream.Stream;

/** V102.1: whether an obstacle sits on a plan record that is out of view. */
public final class HiddenAnchors {

    private HiddenAnchors() {
    }

    /** Judged by the lowest record it is on: a task, else a step, else a goal, else a dream. */
    public static boolean isOnHidden(Obstacle obstacle) {
        return Stream.<HideableEntity>of(obstacle.getRelatedTask(), obstacle.getRelatedStep(), obstacle.getRelatedGoal(),
                        obstacle.getRelatedDream())
                .filter(Objects::nonNull)
                .findFirst()
                .map(HideableEntity::isOutOfView)
                .orElse(false);
    }
}
