package com.visionmapping.service.behaviour;

import com.visionmapping.dto.request.BehaviourBlockRequest;
import com.visionmapping.dto.response.BehaviourBlockResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.entity.enums.BehaviourScript;
import com.visionmapping.repository.BehaviourBlockRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Duration;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * V92 (BRD V92.0.0, FR-92-10 to FR-92-12, FR-92-27 to FR-92-32, NFR-92-04,
 * NFR-92-05): takes one block from the page and answers only "go on", "stop
 * collecting" or "verify", never a score.
 *
 * <p>Not transactional itself: the learning and comparing runs in its own
 * transaction, so a fault there counts as "no data" and never stops the person
 * from working (NFR-92-04).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BehaviourCheckService {

    /** NFR-92-05: blocks per session per hour; more are thrown away. */
    static final int MAX_BLOCKS_PER_HOUR = 120;

    private final BehaviourConsentService consent;
    private final BehaviourProfileService profileService;
    private final BehaviourSessions sessions;
    private final BehaviourBlockRepository blocks;
    private final BehaviourWeekCounter weekCounter;
    private final EntityLookup lookup;
    private final Clock clock;

    /** FR-92-11: a block from someone the check is not open to is thrown away unread. */
    public BehaviourBlockResponse receive(BehaviourBlockRequest request) {
        AppUser user = lookup.currentUser();
        Optional<AuthSession> session = sessions.current();
        if (session.isEmpty() || !consent.collecting(user)) {
            return BehaviourBlockResponse.STOP;
        }
        Long sessionId = session.get().getId();
        if (blocks.countBySessionIdAndCreatedAtAfter(sessionId, clock.instant().minus(Duration.ofHours(1))) >= MAX_BLOCKS_PER_HOUR) {
            return BehaviourBlockResponse.GO_ON;
        }
        BehaviourProfileService.Outcome outcome;
        try {
            outcome = profileService.record(user, sessionId, BehaviourScript.valueOf(request.script()), request.numbers(),
                    sessions.mayTeach(user, session.get()));
        } catch (RuntimeException exception) {
            // NFR-92-04, BO-92-5: no data, and nothing about the block in the log.
            log.warn("A behaviour check block could not be compared ({}); counted as no data",
                    exception.getClass().getSimpleName());
            return BehaviourBlockResponse.GO_ON;
        }
        if (outcome.warning()) {
            // FR-92-32: "Only record" counts the warning and shows nothing.
            weekCounter.add(BehaviourWeekCounter.Kind.WARNING);
        }
        return BehaviourBlockResponse.GO_ON;
    }
}
