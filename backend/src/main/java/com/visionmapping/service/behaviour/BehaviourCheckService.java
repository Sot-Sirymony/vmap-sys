package com.visionmapping.service.behaviour;

import com.visionmapping.dto.request.BehaviourBlockRequest;
import com.visionmapping.dto.response.BehaviourBlockResponse;
import com.visionmapping.dto.response.BehaviourStatusResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.entity.enums.BehaviourAction;
import com.visionmapping.entity.enums.BehaviourScript;
import com.visionmapping.repository.BehaviourBlockRepository;
import com.visionmapping.repository.BehaviourSessionRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * V92 (BRD V92.0.0, FR-92-10 to FR-92-12, FR-92-27 to FR-92-37, NFR-92-04,
 * NFR-92-05): takes one block from the page and answers only "go on", "stop
 * collecting" or "verify", never a score; and lets the person go on after
 * "Verify it's you".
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
    /** FR-92-35: after passing, the session is not asked again for this long. */
    static final Duration QUIET_AFTER_VERIFY = Duration.ofHours(8);
    private static final String TARGET = "session";

    private final BehaviourConsentService consent;
    private final BehaviourProfileService profileService;
    private final BehaviourSettingsService settings;
    private final BehaviourSessions sessions;
    private final BehaviourSessionRepository sessionChanges;
    private final BehaviourBlockRepository blocks;
    private final BehaviourWeekCounter weekCounter;
    private final StepUpService stepUpService;
    private final SecurityEventService securityEvents;
    private final EntityLookup lookup;
    private final Clock clock;

    /** FR-92-11: a block from someone the check is not open to is thrown away unread. */
    public BehaviourBlockResponse receive(BehaviourBlockRequest request) {
        AppUser user = lookup.currentUser();
        Optional<AuthSession> found = sessions.current();
        if (found.isEmpty() || !consent.collecting(user)) {
            return BehaviourBlockResponse.STOP;
        }
        AuthSession session = found.get();
        Instant now = clock.instant();
        boolean askChosen = settings.switches().action() == BehaviourAction.ASK;
        if (askChosen && session.getBehaviourCheckRequiredAt() != null) {
            // Already asked: nothing more is measured until the person verifies.
            return BehaviourBlockResponse.VERIFY;
        }
        if (blocks.countBySessionIdAndCreatedAtAfter(session.getId(), now.minus(Duration.ofHours(1))) >= MAX_BLOCKS_PER_HOUR) {
            return BehaviourBlockResponse.GO_ON;
        }
        BehaviourProfileService.Outcome outcome;
        try {
            outcome = profileService.record(user, session.getId(), BehaviourScript.valueOf(request.script()), request.numbers(),
                    sessions.mayTeach(user, session));
        } catch (RuntimeException exception) {
            // NFR-92-04, BO-92-5: no data, and nothing about the block in the log.
            log.warn("A behaviour check block could not be compared ({}); counted as no data",
                    exception.getClass().getSimpleName());
            return BehaviourBlockResponse.GO_ON;
        }
        if (!outcome.warning()) {
            return BehaviourBlockResponse.GO_ON;
        }
        weekCounter.add(BehaviourWeekCounter.Kind.WARNING);
        // FR-92-32, FR-92-37: "Only record", no way to send codes (D-20-4), or verified a short while ago: counted, nothing shown.
        boolean quiet = session.getBehaviourQuietUntil() != null && session.getBehaviourQuietUntil().isAfter(now);
        if (!askChosen || !stepUpService.active() || quiet) {
            return BehaviourBlockResponse.GO_ON;
        }
        sessionChanges.markRequired(session.getId(), now);
        securityEvents.record(SecurityEventType.BEHAVIOUR_VERIFY_ASKED, SecurityOutcome.SUCCESS, TARGET, session.getId(), null);
        weekCounter.add(BehaviourWeekCounter.Kind.VERIFY_ASKED);
        return BehaviourBlockResponse.VERIFY;
    }

    /**
     * FR-92-35: "Verify it's you" passed. The session goes on, is not asked again
     * for eight hours, may teach from now on, and its recent blocks that were
     * not learned from were the person's after all (FR-92-30).
     */
    public BehaviourStatusResponse verify() {
        stepUpService.requireFromRequest(StepUpAction.BEHAVIOUR_CHECK);
        AppUser user = lookup.currentUser();
        Optional<AuthSession> session = sessions.current();
        if (session.isPresent() && session.get().getBehaviourCheckRequiredAt() != null) {
            Instant now = clock.instant();
            sessionChanges.markVerified(session.get().getId(), now, now.plus(QUIET_AFTER_VERIFY));
            profileService.learnFromSession(user, session.get().getId());
            weekCounter.add(BehaviourWeekCounter.Kind.VERIFIED);
        }
        return consent.status();
    }
}
