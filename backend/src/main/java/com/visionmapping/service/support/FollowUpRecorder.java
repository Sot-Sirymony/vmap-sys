package com.visionmapping.service.support;

import com.visionmapping.entity.FollowUpAction;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.FollowUpActionRepository;
import java.time.Clock;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V42 (D-42-1, D-42-3): records every follow-up action a source gets, and keeps
 * a source to at most {@value #MAX_PER_SOURCE} actions over time. The "one open
 * at a time" rule is checked by the caller against the source's current action.
 */
@Component
@RequiredArgsConstructor
public class FollowUpRecorder {

    public static final int MAX_PER_SOURCE = 10;
    /** V108 (BO-108-1): every line of a review can become an action, so a review holds more than other sources. */
    public static final int MAX_PER_REVIEW = 50;
    static final String TOO_MANY = "This already has %d follow-up actions, the most it can have.";

    private final FollowUpActionRepository repository;
    private final EntityLookup lookup;
    private final Clock clock;
    private final FollowUpAudit audit;

    /** Fails when the source already has the most actions it can have. Call before making the task or step. */
    public void requireRoom(FollowUpSourceType type, Long sourceId, @Nullable Long parentId) {
        int most = type == FollowUpSourceType.REVIEW ? MAX_PER_REVIEW : MAX_PER_SOURCE;
        if (repository.findForSource(lookup.userId(), type, sourceId, parentId).size() >= most) {
            throw new BusinessRuleException(TOO_MANY.formatted(most));
        }
    }

    /**
     * Records the task or step just made for the source, with the source's
     * status before it (V44 FR-08, so Undo can put it back).
     */
    public FollowUpAction record(FollowUpSourceType type, Long sourceId, @Nullable Long parentId,
            @Nullable TaskItem task, @Nullable VisionStep step, @Nullable String previousStatus) {
        return record(type, sourceId, parentId, task, step, previousStatus, null);
    }

    /** The same, with the line of the review the action was made from (V108, FR-108-03). */
    public FollowUpAction record(FollowUpSourceType type, Long sourceId, @Nullable Long parentId,
            @Nullable TaskItem task, @Nullable VisionStep step, @Nullable String previousStatus, @Nullable String sourceText) {
        FollowUpAction saved = repository.save(FollowUpAction.builder()
                .previousStatus(previousStatus)
                .sourceText(sourceText)
                .user(lookup.currentUser())
                .sourceType(type)
                .sourceId(sourceId)
                .parentId(parentId)
                .task(task)
                .step(step)
                .createdAt(Instant.now(clock))
                .build());
        audit.record(saved, com.visionmapping.entity.enums.FollowUpEventType.CREATED);
        return saved;
    }
}
