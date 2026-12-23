package com.visionmapping.repository;

import com.visionmapping.entity.UserPasskey;
import com.visionmapping.entity.enums.SignInOrigin;
import com.visionmapping.entity.enums.UserStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V91 (BRD 91.0.0): saved devices, and the counts the Security access page shows (FR-91-05). */
public interface UserPasskeyRepository extends JpaRepository<UserPasskey, Long> {

    List<UserPasskey> findByUser_IdOrderByCreatedAtAsc(Long userId);

    Optional<UserPasskey> findByIdAndUser_Id(Long id, Long userId);

    @Query("select p from UserPasskey p join fetch p.user where p.credentialId = :credentialId")
    Optional<UserPasskey> findWithUserByCredentialId(@Param("credentialId") String credentialId);

    boolean existsByCredentialId(String credentialId);

    long countByUser_Id(Long userId);

    /** FR-91-05: active accounts, of any role, with at least one saved device. */
    @Query("select count(distinct p.user.id) from UserPasskey p where p.user.status = :active")
    long countPeople(@Param("active") UserStatus active);

    /** FR-91-05: saved devices of active accounts. */
    @Query("select count(p) from UserPasskey p where p.user.status = :active")
    long countDevices(@Param("active") UserStatus active);

    /** FR-91-05, FR-91-08: open sessions opened with the method, of every role (D-91-8: Admins too). */
    @Query("select count(s) from AuthSession s where s.signInMethod = :method and s.revokedAt is null and s.expiresAt > :now")
    long countOpenSessions(@Param("method") SignInOrigin method, @Param("now") Instant now);

    /** FR-91-36: saved devices per person, for the Two-step sign-in admin page. */
    @Query("select p.user.id, count(p) from UserPasskey p where p.user.id in :userIds group by p.user.id")
    List<Object[]> countByUserIds(@Param("userIds") List<Long> userIds);

    /** FR-91-36: the people who have saved a device, so the admin page lists them. */
    @Query("select distinct p.user.id from UserPasskey p")
    List<Long> findUserIdsWithDevices();

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from UserPasskey p where p.user.id = :userId")
    int deleteAllForUser(@Param("userId") Long userId);
}
