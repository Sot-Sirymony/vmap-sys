package com.visionmapping.repository;

import com.visionmapping.entity.EmailSignInRequest;
import java.time.Instant;
import java.util.Collection;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V93 (BRD V93.0.0): sign-in emails. Found only by hash; nothing here can rebuild a link or code. */
public interface EmailSignInRequestRepository extends JpaRepository<EmailSignInRequest, Long> {

    @Query("select r from EmailSignInRequest r join fetch r.user where r.linkHash = :hash")
    Optional<EmailSignInRequest> findByLinkHash(@Param("hash") String hash);

    /** FR-93-27: the newest request made in this browser. */
    @Query("select r from EmailSignInRequest r join fetch r.user where r.browserHash = :hash order by r.createdAt desc, r.id desc")
    java.util.List<EmailSignInRequest> findByBrowserHashNewestFirst(@Param("hash") String hash);

    @Query("select r from EmailSignInRequest r join fetch r.user where r.questionHash = :hash")
    Optional<EmailSignInRequest> findByQuestionHash(@Param("hash") String hash);

    /** FR-93-24: a new request, or a sign-in, cancels every other open one of the account. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update EmailSignInRequest r set r.cancelledAt = :now where r.user.id = :userId and r.usedAt is null "
            + "and r.cancelledAt is null and (:keepId is null or r.id <> :keepId)")
    int cancelOpenForUser(@Param("userId") Long userId, @Param("keepId") Long keepId, @Param("now") Instant now);

    /** FR-93-09: switch 1 off cancels every unused request. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update EmailSignInRequest r set r.cancelledAt = :now where r.usedAt is null and r.cancelledAt is null")
    int cancelAllOpen(@Param("now") Instant now);

    /** FR-93-09: switch 2 off cancels the unused requests of everyone whose role is not one of these. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update EmailSignInRequest r set r.cancelledAt = :now where r.usedAt is null and r.cancelledAt is null "
            + "and r.user.id in (select u.id from AppUser u where u.role not in :roles)")
    int cancelOpenExceptRoles(@Param("roles") Collection<String> roles, @Param("now") Instant now);

    /** NFR-93-09: requests are deleted a day after they were made. */
    @Modifying
    @Query("delete from EmailSignInRequest r where r.createdAt < :before")
    int deleteCreatedBefore(@Param("before") Instant before);

    /** FR-93-04: people whose role keeps them out (FR-93-17): privileged, active, and no authenticator app. */
    @Query("select count(u) from AppUser u where u.status = com.visionmapping.entity.enums.UserStatus.ACTIVE "
            + "and u.role in :privileged and not exists (select t.userId from UserTwoFactor t where t.userId = u.id "
            + "and t.enabledAt is not null and t.method = com.visionmapping.entity.enums.TwoFactorMethod.TOTP)")
    long countPrivilegedWithoutApp(@Param("privileged") Collection<String> privileged);

    /** FR-93-04: people whose second step is an email code (FR-93-18). */
    @Query("select count(u) from AppUser u where u.status = com.visionmapping.entity.enums.UserStatus.ACTIVE "
            + "and exists (select t.userId from UserTwoFactor t where t.userId = u.id and t.enabledAt is not null "
            + "and t.method = com.visionmapping.entity.enums.TwoFactorMethod.EMAIL)")
    long countWithEmailSecondStep();

    /** FR-93-04: people who signed in by email since the given time. */
    @Query("select count(distinct e.actorId) from SecurityEvent e where e.eventType = "
            + "com.visionmapping.security.audit.SecurityEventType.EMAIL_SIGN_IN_SUCCEEDED and e.occurredAt > :since")
    long countPeopleSignedInSince(@Param("since") Instant since);
}
