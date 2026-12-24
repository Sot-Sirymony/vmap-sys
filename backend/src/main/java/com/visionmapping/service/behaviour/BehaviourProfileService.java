package com.visionmapping.service.behaviour;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.BehaviourBlock;
import com.visionmapping.entity.BehaviourProfile;
import com.visionmapping.entity.enums.BehaviourProfileState;
import com.visionmapping.entity.enums.BehaviourResult;
import com.visionmapping.entity.enums.BehaviourScript;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.BehaviourBlockRepository;
import com.visionmapping.repository.BehaviourProfileRepository;
import com.visionmapping.service.behaviour.BehaviourNumbers.Running;
import com.visionmapping.service.support.SecretCipher;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V92 (BRD V92.0.0, FR-92-24 to FR-92-31, NFR-92-09): learning a person's
 * usual rhythm and comparing each new block with it.
 *
 * <p>Profiles and blocks are sealed with SecretCipher (FR-92-25). The profile
 * keeps only running averages and spreads; a block keeps its summary numbers
 * for 14 days. Nothing here is ever written to the log (BO-92-5).
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class BehaviourProfileService {

    /** FR-92-24. */
    static final int MAX_PROFILES = 5;
    /** FR-92-25, NFR-92-09. */
    static final Duration BLOCKS_KEPT = Duration.ofDays(14);
    /** D-92-7: profiles are deleted after 30 days off. */
    static final Duration PROFILES_KEPT_OFF = Duration.ofDays(30);
    /** FR-92-30: blocks of the last hour of a session are learned from once the person verified. */
    static final Duration LEARN_AFTER_VERIFY = Duration.ofHours(1);

    private final BehaviourProfileRepository profiles;
    private final BehaviourBlockRepository blocks;
    private final AppUserRepository users;
    private final BehaviourConsentService consent;
    private final SecretCipher cipher;
    private final Clock clock;

    /** What one block led to. */
    public record Outcome(BehaviourResult result, boolean warning) {

        static final Outcome THROWN_AWAY = new Outcome(BehaviourResult.UNSURE, false);
    }

    /**
     * FR-92-27 to FR-92-31: learns from or compares one block, keeps it, and says
     * whether it raised a warning. While learning nothing is ever flagged.
     *
     * @param mayTeach this session may teach the profile (FR-92-28)
     */
    public Outcome record(AppUser user, Long sessionId, BehaviourScript script, Map<String, Double> numbers, boolean mayTeach) {
        Optional<BehaviourProfile> found = profiles.findByUser_IdAndScriptAndDevice(user.getId(), script, BehaviourProfile.KEYBOARD);
        if (found.isEmpty() && profiles.countByUser_Id(user.getId()) >= MAX_PROFILES) {
            return Outcome.THROWN_AWAY;
        }
        BehaviourProfile profile = found.orElseGet(() -> BehaviourProfile.builder().user(user).script(script)
                .device(BehaviourProfile.KEYBOARD).state(BehaviourProfileState.LEARNING).build());
        Map<String, Running> usual = BehaviourNumbers.readProfile(cipher.decrypt(profile.getNumbers()).orElse(null));

        BehaviourResult result;
        boolean warning = false;
        if (profile.getState() == BehaviourProfileState.LEARNING) {
            result = BehaviourResult.LEARNING;
        } else {
            result = BehaviourCompare.compare(usual, numbers);
            // FR-92-29: only unusual typing blocks in a row; anything else breaks the row.
            profile.setUnusualStreak(result == BehaviourResult.UNUSUAL ? profile.getUnusualStreak() + 1 : 0);
            if (profile.getUnusualStreak() >= BehaviourCompare.WARNING_STREAK) {
                warning = true;
                profile.setUnusualStreak(0);
            }
        }
        // FR-92-30: learn only from usual blocks (and every block while learning), and only in a session that may teach.
        boolean learn = mayTeach && (result == BehaviourResult.LEARNING || result == BehaviourResult.USUAL);
        if (learn) {
            learnInto(profile, usual, numbers);
        }
        profiles.save(profile);
        blocks.save(BehaviourBlock.builder().user(user).profile(profile).sessionId(sessionId)
                .numbers(cipher.encrypt(BehaviourNumbers.writeBlock(numbers))).result(result).warning(warning).learned(learn)
                .build());
        return new Outcome(result, warning);
    }

    /**
     * FR-92-30: after the person passed "Verify it's you", the session's recent
     * blocks that were not learned from were theirs after all, so the profile
     * follows the change.
     */
    public int learnFromSession(AppUser user, Long sessionId) {
        List<BehaviourBlock> waiting = blocks.findBySessionIdAndLearnedFalseAndResultInAndCreatedAtAfterOrderByIdAsc(sessionId,
                EnumSet.allOf(BehaviourResult.class), clock.instant().minus(LEARN_AFTER_VERIFY));
        int learned = 0;
        for (BehaviourBlock block : waiting) {
            BehaviourProfile profile = block.getProfile();
            if (!profile.getUser().getId().equals(user.getId())) {
                continue;
            }
            Map<String, Running> usual = BehaviourNumbers.readProfile(cipher.decrypt(profile.getNumbers()).orElse(null));
            learnInto(profile, usual, BehaviourNumbers.readBlock(cipher.decrypt(block.getNumbers()).orElse(null)));
            profile.setUnusualStreak(0);
            block.setLearned(true);
            learned++;
        }
        return learned;
    }

    /**
     * NFR-92-09, D-92-7: every night, blocks older than 14 days go, and so do the
     * profiles of people the check has not been open to for 30 days.
     */
    @Scheduled(cron = "${app.behaviour.cleanup-cron:0 50 3 * * *}")
    public void deleteOldData() {
        Instant now = clock.instant();
        int oldBlocks = blocks.deleteCreatedBefore(now.minus(BLOCKS_KEPT));
        int people = 0;
        for (Long userId : profiles.findUserIdsUnchangedSince(now.minus(PROFILES_KEPT_OFF))) {
            Optional<AppUser> user = users.findById(userId);
            if (user.isEmpty() || !consent.allowed(user.get())) {
                consent.deleteData(userId);
                people++;
            }
        }
        if (oldBlocks > 0 || people > 0) {
            log.info("Behaviour check clean-up: {} old blocks deleted, profiles of {} people deleted", oldBlocks, people);
        }
    }

    private void learnInto(BehaviourProfile profile, Map<String, Running> usual, Map<String, Double> numbers) {
        profile.setNumbers(cipher.encrypt(BehaviourNumbers.writeProfile(BehaviourNumbers.learn(usual, numbers))));
        profile.setBlocks(profile.getBlocks() + 1);
        LocalDate today = LocalDate.now(clock.withZone(ZoneOffset.UTC));
        if (!today.equals(profile.getLastDay())) {
            profile.setDays(profile.getDays() + 1);
            profile.setLastDay(today);
        }
        if (profile.getState() == BehaviourProfileState.LEARNING && profile.getBlocks() >= BehaviourCompare.READY_BLOCKS
                && profile.getDays() >= BehaviourCompare.READY_DAYS) {
            profile.setState(BehaviourProfileState.READY);
        }
    }
}
