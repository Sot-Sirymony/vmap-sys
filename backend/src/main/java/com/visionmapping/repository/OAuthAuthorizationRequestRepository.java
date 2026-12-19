package com.visionmapping.repository;

import com.visionmapping.entity.OAuthAuthorizationRequest;
import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OAuthAuthorizationRequestRepository extends JpaRepository<OAuthAuthorizationRequest, Long> {

    @Query("select r from OAuthAuthorizationRequest r join fetch r.client where r.requestKeyHash = :hash")
    Optional<OAuthAuthorizationRequest> findByRequestKeyHash(@Param("hash") String hash);

    @Query("select r from OAuthAuthorizationRequest r join fetch r.client left join fetch r.user where r.codeHash = :hash")
    Optional<OAuthAuthorizationRequest> findByCodeHash(@Param("hash") String hash);

    /** Requests past their time that never became a grant. */
    @Modifying
    @Query("delete from OAuthAuthorizationRequest r where r.expiresAt < :before and r.grantId is null")
    int deleteExpired(@Param("before") Instant before);
}
