package com.visionmapping.repository;

import com.visionmapping.entity.OAuthGrant;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OAuthGrantRepository extends JpaRepository<OAuthGrant, Long> {

    @Query("select g from OAuthGrant g join fetch g.client where g.user.id = :userId and g.revokedAt is null order by g.createdAt desc")
    List<OAuthGrant> findActiveByUser(@Param("userId") Long userId);

    @Query("select g from OAuthGrant g join fetch g.client where g.id = :id and g.user.id = :userId")
    Optional<OAuthGrant> findOwned(@Param("id") Long id, @Param("userId") Long userId);

    /** FR-72-08: a password change, two-step sign-in or a block ends every connection of the user. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update OAuthGrant g set g.revokedAt = :now, g.revokedReason = :reason, g.updatedAt = :now "
            + "where g.user.id = :userId and g.revokedAt is null")
    int revokeAllForUser(@Param("userId") Long userId, @Param("reason") String reason, @Param("now") Instant now);
}
