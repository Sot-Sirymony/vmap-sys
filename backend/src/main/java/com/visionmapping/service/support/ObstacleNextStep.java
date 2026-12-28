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
 *   <li>Someone is still Asked although their message was answered: Write down the answer (V106).</li>
 *   <li>A request on it is due (V106, {@link WaitingRequests}): Follow up.</li>
 *   <li>A helper still To ask: Ask for help.</li>
 *   <li>A helper Asked or Helping: Waiting.</li>
 *   <li>Every helper Done: Close. Only people who cannot help: Find help.</li>
 * </ol>
 *
 * A Resolved, Accepted or archived obstacle has no next step.
 */
public final class ObstacleNextStep {

    public enum Kind { FIND_HELP, ASK, WAITING, FOLLOW_UP, WRITE_ANSWER, CLOSE }

    /** The step and the helper it is about, when there is one. */
    public record Step(Kind kind, @Nullable Long helperId) {
    }

    private ObstacleNextStep() {
    }

    /** {@code requests} are the ones on this obstacle, from {@link WaitingRequests}. */
    @Nullable
    public static Step of(Obstacle obstacle, LocalDate today, List<WaitingRequests.Request> requests) {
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
        Optional<ObstacleHelper> answered = first(links, requests, request -> !request.waiting());
        if (answered.isPresent()) {
            return new Step(Kind.WRITE_ANSWER, answered.get().getHelper().getId());
        }
        Optional<ObstacleHelper> due = first(links, requests, request -> request.isDue(today));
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
        if (waiting.isPresent()) {
            return new Step(Kind.WAITING, waiting.get().getHelper().getId());
        }
        boolean helped = links.stream().anyMatch(link -> link.getHelpStatus() == HelpStatus.DONE);
        return new Step(helped ? Kind.CLOSE : Kind.FIND_HELP, null);
    }

    /** The first person still Asked whose request matches. */
    private static Optional<ObstacleHelper> first(List<ObstacleHelper> links, List<WaitingRequests.Request> requests,
            java.util.function.Predicate<WaitingRequests.Request> matches) {
        return links.stream()
                .filter(link -> link.getHelpStatus() == HelpStatus.ASKED)
                .filter(link -> requests.stream().anyMatch(request -> request.link() == link && matches.test(request)))
                .findFirst();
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
