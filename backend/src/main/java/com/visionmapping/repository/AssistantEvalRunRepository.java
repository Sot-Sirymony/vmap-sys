package com.visionmapping.repository;

import com.visionmapping.entity.AssistantEvalRun;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/** V84 (FR-84-05): the stored runs of the assistant's test set. */
public interface AssistantEvalRunRepository extends JpaRepository<AssistantEvalRun, Long> {

    Optional<AssistantEvalRun> findFirstByOrderByRanAtDescIdDesc();
}
