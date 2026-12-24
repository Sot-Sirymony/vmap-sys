package com.visionmapping.service.behaviour;

import com.visionmapping.dto.response.BehaviourExport;
import com.visionmapping.dto.response.BehaviourStatusResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.entity.BehaviourConsentEvent;
import com.visionmapping.entity.BehaviourEnrolment;
import com.visionmapping.entity.BehaviourProfile;
import com.visionmapping.entity.enums.BehaviourAction;
import com.visionmapping.entity.enums.BehaviourConsentAction;
import com.visionmapping.entity.enums.BehaviourProfileState;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.repository.BehaviourBlockRepository;
import com.visionmapping.repository.BehaviourConsentEventRepository;
import com.visionmapping.repository.BehaviourEnrolmentRepository;
import com.visionmapping.repository.BehaviourProfileRepository;
import com.visionmapping.repository.BehaviourSessionRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.SecretCipher;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V92 (BRD V92.0.0, D-92-4, FR-92-10 to FR-92-19, FR-92-26): each person's own
 * behaviour check. Off for everyone until they read the text and agree; no
 * Admin can agree for someone else or see who said no (BR-92-3). Saying no
 * changes nothing else (FR-92-18).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class BehaviourConsentService {

    /** FR-92-19: the version of the five points the person agrees to. A new version asks again. */
    public static final String TEXT_VERSION = "92.0.0-1";
    /** FR-92-17, FR-92-38. */
    static final Duration PAUSE = Duration.ofDays(7);
    static final String NOT_AVAILABLE = "The behaviour check is not available for your account.";
    static final String TURN_ON_FIRST = "Turn the behaviour check on first.";
    private static final String TARGET = "behaviour-check";

    private final BehaviourSettingsService settings;
    private final BehaviourEnrolmentRepository enrolments;
    private final BehaviourConsentEventRepository events;
    private final BehaviourProfileRepository profiles;
    private final BehaviourBlockRepository blocks;
    private final BehaviourSessionRepository behaviourSessions;
    private final BehaviourSessions sessions;
    private final EntityLookup lookup;
    private final SecurityEventService securityEvents;
    private final SecretCipher cipher;
    private final Clock clock;

    // ---------- the check every measurement passes ----------

    /** FR-92-10: switch 1 on, and (Admin or switch 2 on), and the person agreed to this text. */
    @Transactional(readOnly = true)
    public boolean allowed(AppUser user) {
        return settings.switches().allows(user) && agreed(enrolments.findByUser_Id(user.getId()));
    }

    /** FR-92-11, FR-92-17: allowed and not paused, so the page may measure. */
    @Transactional(readOnly = true)
    public boolean collecting(AppUser user) {
        Optional<BehaviourEnrolment> enrolment = enrolments.findByUser_Id(user.getId());
        return settings.switches().allows(user) && agreed(enrolment) && !paused(enrolment);
    }

    // ---------- the person's card ----------

    /** FR-92-14 to FR-92-16. */
    @Transactional(readOnly = true)
    public BehaviourStatusResponse status() {
        return status(lookup.currentUser());
    }

    BehaviourStatusResponse status(AppUser user) {
        BehaviourSettingsService.Switches switches = settings.switches();
        Optional<BehaviourEnrolment> enrolment = enrolments.findByUser_Id(user.getId());
        List<BehaviourProfile> saved = profiles.findByUser_IdOrderByIdAsc(user.getId());
        boolean available = switches.allows(user);
        boolean agreed = agreed(enrolment);
        boolean paused = agreed && paused(enrolment);
        boolean collect = available && agreed && !paused;
        String state;
        if (!agreed) {
            state = "OFF";
        } else if (!available) {
            state = "TURNED_OFF_BY_ADMIN";
        } else if (paused) {
            state = "PAUSED";
        } else {
            state = saved.stream().anyMatch(profile -> profile.getState() == BehaviourProfileState.READY) ? "READY" : "LEARNING";
        }
        AuthSession session = collect ? sessions.current().orElse(null) : null;
        boolean verifyRequired = session != null && switches.action() == BehaviourAction.ASK
                && session.getBehaviourCheckRequiredAt() != null;
        return new BehaviourStatusResponse(available || agreed || !saved.isEmpty(), available, state, learningPercent(saved),
                paused ? enrolment.get().getPausedUntil() : null, collect, collect && sessions.mayTeach(user, session),
                verifyRequired, TEXT_VERSION);
    }

    /** FR-92-15, FR-92-19: "I agree, turn it on". Only for people the switches allow (AC-92-02). */
    public BehaviourStatusResponse agree() {
        AppUser user = lookup.currentUser();
        if (!settings.switches().allows(user)) {
            throw new StateConflictException(NOT_AVAILABLE);
        }
        BehaviourEnrolment enrolment = enrolments.findByUser_Id(user.getId())
                .orElseGet(() -> BehaviourEnrolment.builder().user(user).build());
        if (agreed(Optional.of(enrolment))) {
            return status(user);
        }
        enrolment.setAgreed(true);
        enrolment.setTextVersion(TEXT_VERSION);
        enrolment.setAgreedAt(clock.instant());
        enrolment.setPausedUntil(null);
        enrolments.save(enrolment);
        record(user, BehaviourConsentAction.GIVEN);
        securityEvents.record(SecurityEventType.BEHAVIOUR_CONSENT_GIVEN, SecurityOutcome.SUCCESS, TARGET, null,
                "text " + TEXT_VERSION);
        return status(user);
    }

    /** FR-92-17: "Pause for 7 days"; also "This was me, stop asking" (FR-92-38). No reason asked. */
    public BehaviourStatusResponse pause() {
        AppUser user = lookup.currentUser();
        BehaviourEnrolment enrolment = agreedEnrolment(user);
        enrolment.setPausedUntil(clock.instant().plus(PAUSE));
        record(user, BehaviourConsentAction.PAUSED);
        behaviourSessions.clearRequestsOf(user.getId());
        return status(user);
    }

    /** FR-92-17: "Start learning again": the profiles and blocks go, the agreement stays. */
    public BehaviourStatusResponse restart() {
        AppUser user = lookup.currentUser();
        BehaviourEnrolment enrolment = agreedEnrolment(user);
        enrolment.setPausedUntil(null);
        enrolments.saveAndFlush(enrolment);
        deleteData(user.getId());
        record(user, BehaviourConsentAction.RESTARTED);
        behaviourSessions.clearRequestsOf(user.getId());
        return status(lookup.currentUser());
    }

    /**
     * FR-92-17, AC-92-13: "Turn off and delete my data". Works whatever the
     * switches say, so nobody's data outlives their wish. The consent history
     * stays, so the export shows both dates.
     */
    public BehaviourStatusResponse withdraw() {
        AppUser user = lookup.currentUser();
        Optional<BehaviourEnrolment> enrolment = enrolments.findByUser_Id(user.getId());
        boolean wasAgreed = enrolment.map(BehaviourEnrolment::isAgreed).orElse(false);
        enrolment.ifPresent(found -> {
            found.setAgreed(false);
            found.setPausedUntil(null);
            enrolments.saveAndFlush(found);
        });
        deleteData(user.getId());
        if (wasAgreed) {
            record(user, BehaviourConsentAction.WITHDRAWN);
            securityEvents.record(SecurityEventType.BEHAVIOUR_CONSENT_WITHDRAWN, SecurityOutcome.SUCCESS, TARGET, null,
                    "profiles and blocks deleted");
        }
        behaviourSessions.clearRequestsOf(user.getId());
        return status(lookup.currentUser());
    }

    /** FR-92-26. */
    @Transactional(readOnly = true)
    public BehaviourExport forExport(Long userId) {
        Optional<BehaviourEnrolment> enrolment = enrolments.findByUser_Id(userId);
        return new BehaviourExport(
                enrolment.map(BehaviourEnrolment::isAgreed).orElse(false),
                enrolment.map(BehaviourEnrolment::getTextVersion).orElse(null),
                enrolment.map(BehaviourEnrolment::getAgreedAt).orElse(null),
                enrolment.map(BehaviourEnrolment::getPausedUntil).orElse(null),
                events.findByUser_IdOrderByCreatedAtAscIdAsc(userId).stream()
                        .map(event -> new BehaviourExport.ConsentEvent(event.getAction().name(), event.getTextVersion(),
                                event.getCreatedAt()))
                        .toList(),
                profiles.findByUser_IdOrderByIdAsc(userId).stream().map(this::exported).toList());
    }

    /** Profiles first: their blocks go with them. */
    void deleteData(Long userId) {
        blocks.deleteByUserId(userId);
        profiles.deleteByUserId(userId);
    }

    private BehaviourExport.Profile exported(BehaviourProfile profile) {
        Map<String, BehaviourExport.Average> numbers = new LinkedHashMap<>();
        BehaviourNumbers.readProfile(cipher.decrypt(profile.getNumbers()).orElse(null)).forEach((name, running) ->
                numbers.put(name, new BehaviourExport.Average(running.count(), running.mean(), running.spread())));
        return new BehaviourExport.Profile(profile.getScript().name(), profile.getDevice(), profile.getState().name(),
                profile.getBlocks(), profile.getDays(), profile.getCreatedAt(), profile.getUpdatedAt(), numbers);
    }

    private BehaviourEnrolment agreedEnrolment(AppUser user) {
        return enrolments.findByUser_Id(user.getId())
                .filter(found -> agreed(Optional.of(found)))
                .orElseThrow(() -> new BusinessRuleException(TURN_ON_FIRST));
    }

    private void record(AppUser user, BehaviourConsentAction action) {
        events.save(BehaviourConsentEvent.builder().user(user).action(action).textVersion(TEXT_VERSION).build());
    }

    /** FR-92-19: agreed to this version of the text; a changed text asks again. */
    private static boolean agreed(Optional<BehaviourEnrolment> enrolment) {
        return enrolment.filter(BehaviourEnrolment::isAgreed).map(BehaviourEnrolment::getTextVersion)
                .filter(TEXT_VERSION::equals).isPresent();
    }

    private boolean paused(Optional<BehaviourEnrolment> enrolment) {
        @Nullable Instant until = enrolment.map(BehaviourEnrolment::getPausedUntil).orElse(null);
        return until != null && until.isAfter(clock.instant());
    }

    /** FR-92-16, FR-92-27: the furthest profile; blocks and days both count, so it is the slower of the two. */
    static int learningPercent(List<BehaviourProfile> saved) {
        int best = 0;
        for (BehaviourProfile profile : saved) {
            if (profile.getState() == BehaviourProfileState.READY) {
                return 100;
            }
            double share = Math.min((double) profile.getBlocks() / BehaviourCompare.READY_BLOCKS,
                    (double) profile.getDays() / BehaviourCompare.READY_DAYS);
            best = Math.max(best, (int) Math.min(99, Math.floor(share * 100)));
        }
        return best;
    }
}
