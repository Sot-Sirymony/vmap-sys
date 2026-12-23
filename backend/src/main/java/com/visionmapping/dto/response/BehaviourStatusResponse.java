package com.visionmapping.dto.response;

import java.time.Instant;
import org.jspecify.annotations.Nullable;

/**
 * V92 (FR-92-14 to FR-92-16): a person's own behaviour check, in words the
 * card can show. Never a score or a result.
 *
 * @param visible         the switches allow this person, or they still have saved data (FR-92-14)
 * @param available       the switches allow this person now
 * @param state           OFF, LEARNING, READY, PAUSED or TURNED_OFF_BY_ADMIN (FR-92-16)
 * @param learningPercent how far learning has come, 0 to 100
 * @param collect         the page may measure now (FR-92-10, FR-92-11)
 * @param sessionLearns   this session may teach the profile (FR-92-28)
 * @param verifyRequired  this session must verify before going on (FR-92-34)
 * @param textVersion     the version of the text the person is asked to agree to (FR-92-19)
 */
public record BehaviourStatusResponse(
        boolean visible,
        boolean available,
        String state,
        int learningPercent,
        @Nullable Instant pausedUntil,
        boolean collect,
        boolean sessionLearns,
        boolean verifyRequired,
        String textVersion) {
}
