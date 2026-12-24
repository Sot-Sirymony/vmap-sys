package com.visionmapping.repository;

import com.visionmapping.entity.WebAuthnChallenge;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V91 (NFR-91-02, NFR-91-09): one-time WebAuthn challenges. */
public interface WebAuthnChallengeRepository extends JpaRepository<WebAuthnChallenge, Long> {

    Optional<WebAuthnChallenge> findByChallengeHashAndPurpose(String challengeHash, WebAuthnChallenge.Purpose purpose);

    /** Uses a challenge up; 1 only for the first caller, while it is unused and in time (single use under races). */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update WebAuthnChallenge c set c.usedAt = :now where c.id = :id and c.usedAt is null and c.expiresAt > :now")
    int use(@Param("id") Long id, @Param("now") Instant now);

    /** NFR-91-09: challenges that ran out or were used, before the given time. */
    @Modifying
    @Query("delete from WebAuthnChallenge c where c.expiresAt < :before")
    int deleteExpiredBefore(@Param("before") Instant before);
}
