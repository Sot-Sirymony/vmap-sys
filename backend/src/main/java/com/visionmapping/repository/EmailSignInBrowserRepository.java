package com.visionmapping.repository;

import com.visionmapping.entity.EmailSignInBrowser;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V93 (FR-93-31): browsers already seen signing in to an account by email. */
public interface EmailSignInBrowserRepository extends JpaRepository<EmailSignInBrowser, Long> {

    Optional<EmailSignInBrowser> findByUserIdAndBrowserHash(Long userId, String browserHash);

    /** NFR-93-09: a browser not used for a year is forgotten, so its next email sign-in sends the notice again. */
    @Modifying
    @Query("delete from EmailSignInBrowser b where b.lastUsedAt < :before")
    int deleteLastUsedBefore(@Param("before") Instant before);
}
