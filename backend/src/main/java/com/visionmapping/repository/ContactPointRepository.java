package com.visionmapping.repository;

import com.visionmapping.entity.ContactPoint;
import org.springframework.data.jpa.repository.JpaRepository;

/** V44 (FR-21): agreed points, for follow-up labels. */
public interface ContactPointRepository extends JpaRepository<ContactPoint, Long> {
}
