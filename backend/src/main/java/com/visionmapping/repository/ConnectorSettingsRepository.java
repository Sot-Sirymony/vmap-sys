package com.visionmapping.repository;

import com.visionmapping.entity.ConnectorSettings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConnectorSettingsRepository extends JpaRepository<ConnectorSettings, Long> {
}
