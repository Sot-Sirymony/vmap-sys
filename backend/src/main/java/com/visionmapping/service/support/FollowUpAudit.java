package com.visionmapping.service.support;

import com.visionmapping.entity.FollowUpAction;
import com.visionmapping.entity.FollowUpEvent;
import com.visionmapping.entity.enums.FollowUpEventType;
import com.visionmapping.repository.FollowUpEventRepository;
import java.time.Clock;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * V44 (NFR-07): records each conversion, undo and answer to "Is it resolved?"
 * with the user, time, source and task or step, in the same transaction as
 * the change itself, and in the server log.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class FollowUpAudit {

    private final FollowUpEventRepository repository;
    private final Clock clock;

    public void record(FollowUpAction action, FollowUpEventType event) {
        String kind = action.getTask() != null ? "TASK" : action.getStep() != null ? "STEP" : null;
        Long recordId = action.getTask() != null ? action.getTask().getId() : action.getStep() != null ? action.getStep().getId() : null;
        repository.save(FollowUpEvent.builder()
                .userId(action.getUser().getId())
                .followUpId(action.getId())
                .event(event)
                .sourceType(action.getSourceType())
                .sourceId(action.getSourceId())
                .recordKind(kind)
                .recordId(recordId)
                .createdAt(Instant.now(clock))
                .build());
        log.info("Follow-up {} {}: {} {} -> {} {}", action.getId(), event, action.getSourceType(), action.getSourceId(), kind, recordId);
    }
}
