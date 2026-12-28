package com.visionmapping.repository;

import com.visionmapping.entity.LearningModuleContent;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface LearningModuleContentRepository extends JpaRepository<LearningModuleContent, Long> {

    List<LearningModuleContent> findByLanguage(String language);

    Optional<LearningModuleContent> findByModuleNumberAndLanguage(Integer moduleNumber, String language);

    /** V119 (NFR-119-02): held until the change is saved, so two people cannot both change the same version. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from LearningModuleContent c where c.moduleNumber = :moduleNumber and c.language = :language")
    Optional<LearningModuleContent> findForChange(Integer moduleNumber, String language);
}
