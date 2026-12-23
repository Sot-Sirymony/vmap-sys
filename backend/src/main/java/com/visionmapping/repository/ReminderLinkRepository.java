package com.visionmapping.repository;

import com.visionmapping.entity.ReminderLink;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReminderLinkRepository extends JpaRepository<ReminderLink, Long> {

    @Query("select l from ReminderLink l join fetch l.user where l.tokenHash = :hash")
    Optional<ReminderLink> findByHash(@Param("hash") String hash);

    /** FR-87-15: of two presses at the same moment only one gets 1. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update ReminderLink l set l.usedAt = :now, l.updatedAt = :now where l.id = :id and l.usedAt is null")
    int use(@Param("id") Long id, @Param("now") Instant now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update ReminderLink l set l.undoneAt = :now, l.updatedAt = :now where l.id = :id and l.usedAt is not null and l.undoneAt is null")
    int undo(@Param("id") Long id, @Param("now") Instant now);

    long deleteByExpiresAtBefore(Instant time);
}
