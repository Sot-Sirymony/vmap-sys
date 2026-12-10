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
import org.springframework.lang.Nullable;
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
    static final String TOO_MANY = "This already has " + MAX_PER_SOURCE + " follow-up actions, the most it can have.";

    private final FollowUpActionRepository repository;
    private final EntityLookup lookup;
    private final Clock clock;

    /** Fails when the source already has the most actions it can have. Call before making the task or step. */
    public void requireRoom(FollowUpSourceType type, Long sourceId, @Nullable Long parentId) {
        if (repository.findForSource(lookup.userId(), type, sourceId, parentId).size() >= MAX_PER_SOURCE) {
            throw new BusinessRuleException(TOO_MANY);
        }
    }

    /** Records the task or step just made for the source. */
    public FollowUpAction record(FollowUpSourceType type, Long sourceId, @Nullable Long parentId,
            @Nullable TaskItem task, @Nullable VisionStep step) {
        return repository.save(FollowUpAction.builder()
                .user(lookup.currentUser())
                .sourceType(type)
                .sourceId(sourceId)
                .parentId(parentId)
                .task(task)
                .step(step)
                .createdAt(Instant.now(clock))
                .build());
    }
}
