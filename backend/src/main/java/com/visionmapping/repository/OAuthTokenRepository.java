package com.visionmapping.repository;

import com.visionmapping.entity.OAuthToken;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OAuthTokenRepository extends JpaRepository<OAuthToken, Long> {

    /** Every MCP call: the token, its grant, the grant's app and user in one query. */
    @Query("select t from OAuthToken t join fetch t.grant g join fetch g.client join fetch g.user where t.tokenHash = :hash")
    Optional<OAuthToken> findWithGrant(@Param("hash") String hash);

    /** Tokens long past use, for the nightly tidy-up. */
    @Modifying
    @Query("delete from OAuthToken t where t.expiresAt < :before")
    int deleteExpired(@Param("before") Instant before);
}
