package com.visionmapping.service.support;

import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.ObstacleHelper;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.ObstacleStatus;
import com.visionmapping.entity.enums.WorkStatus;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * V80 (FR-80-03, BO-80-5): the one next step for an open obstacle, from its helpers and its step.
 *
 * <ol>
 *   <li>No helper yet: Find help.</li>
 *   <li>Its task or step is finished: Close.</li>
 *   <li>A helper Asked 7 or more days ago (the V48 follow-up rule, Q-48-3): Follow up.</li>
 *   <li>A helper still To ask: Ask for help.</li>
 *   <li>A helper Asked or Helping: Waiting.</li>
 *   <li>Every helper Done: Close.</li>
 * </ol>
 *
 * A Resolved, Accepted or archived obstacle has no next step.
 */
public final class ObstacleNextStep {

    /** Q-48-3, FR-80-17: an Asked helper is followed up after this many days. */
    public static final int FOLLOW_UP_DAYS = 7;

    public enum Kind { FIND_HELP, ASK, WAITING, FOLLOW_UP, CLOSE }

    /** The step and the helper it is about, when there is one. */
    public record Step(Kind kind, @Nullable Long helperId) {
    }

    private ObstacleNextStep() {
    }

    @Nullable
    public static Step of(Obstacle obstacle, LocalDate today) {
        if (obstacle.isArchived() || obstacle.getStatus() == ObstacleStatus.RESOLVED || obstacle.getStatus() == ObstacleStatus.ACCEPTED) {
            return null;
        }
        List<ObstacleHelper> links = obstacle.getHelperLinks().stream().filter(link -> !link.getHelper().isArchived()).toList();
        if (links.isEmpty()) {
            return new Step(Kind.FIND_HELP, null);
        }
        if (anchorFinished(obstacle)) {
            return new Step(Kind.CLOSE, null);
        }
        LocalDate askedBy = today.minusDays(FOLLOW_UP_DAYS);
        Optional<ObstacleHelper> due = links.stream()
                .filter(link -> link.getHelpStatus() == HelpStatus.ASKED && link.getAskedOn() != null && !link.getAskedOn().isAfter(askedBy))
                .findFirst();
        if (due.isPresent()) {
            return new Step(Kind.FOLLOW_UP, due.get().getHelper().getId());
        }
        Optional<ObstacleHelper> toAsk = links.stream().filter(link -> link.getHelpStatus() == HelpStatus.TO_ASK).findFirst();
        if (toAsk.isPresent()) {
            return new Step(Kind.ASK, toAsk.get().getHelper().getId());
        }
        Optional<ObstacleHelper> waiting = links.stream()
                .filter(link -> link.getHelpStatus() == HelpStatus.ASKED || link.getHelpStatus() == HelpStatus.HELPING)
                .findFirst();
        return waiting.map(link -> new Step(Kind.WAITING, link.getHelper().getId())).orElseGet(() -> new Step(Kind.CLOSE, null));
    }

    private static boolean anchorFinished(Obstacle obstacle) {
        TaskItem task = obstacle.getRelatedTask();
        if (task != null) {
            return task.getStatus() == WorkStatus.COMPLETED;
        }
        VisionStep step = obstacle.getRelatedStep();
        return step != null && step.getStatus() == WorkStatus.COMPLETED;
    }
}
