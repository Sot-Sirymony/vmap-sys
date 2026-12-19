package com.visionmapping.repository;

import com.visionmapping.entity.OAuthClient;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OAuthClientRepository extends JpaRepository<OAuthClient, Long> {

    Optional<OAuthClient> findByClientId(String clientId);

    List<OAuthClient> findByRegisteredByOrderByCreatedAtDesc(String registeredBy);
}
