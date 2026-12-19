package com.visionmapping.repository;

import com.visionmapping.entity.ConnectorChange;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConnectorChangeRepository extends JpaRepository<ConnectorChange, Long> {

    List<ConnectorChange> findByUserIdOrderByChangedAtDescIdDesc(Long userId, Pageable page);
}
