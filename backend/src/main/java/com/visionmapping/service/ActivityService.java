package com.visionmapping.service;

import com.visionmapping.entity.AppUser;
import com.visionmapping.repository.AttitudeCheckInRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import java.time.Instant;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * When a user last did something: changed a step or task, or checked in. Used
 * by the coach's at-risk flag (V9, v0.1 FR-17) and Today. Reminders also count a
 * visit to Today, so they have their own rule (V87, ReminderQuiet).
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ActivityService {

    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    private final AttitudeCheckInRepository attitudeCheckInRepository;

    /** The latest activity, or the day the account was created when there is none. */
    public Instant lastActivity(AppUser user) {
        return lastChange(user).orElse(user.getCreatedAt());
    }

    /** V104 (FR-104-05): the latest activity; empty for somebody who never started. */
    public Optional<Instant> lastChange(AppUser user) {
        return Stream.of(
                        visionStepRepository.findLastUpdatedAt(user.getId()),
                        taskItemRepository.findLastUpdatedAt(user.getId()),
                        attitudeCheckInRepository.findLastUpdatedAt(user.getId()))
                .filter(Objects::nonNull)
                .max(Instant::compareTo);
    }
}
