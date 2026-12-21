package com.visionmapping.repository;

import com.visionmapping.entity.SelfAssessmentItem;
import com.visionmapping.entity.enums.GapCoverMethod;
import com.visionmapping.entity.enums.Relevance;
import com.visionmapping.entity.enums.StrengthKind;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SelfAssessmentItemRepository
        extends JpaRepository<SelfAssessmentItem, Long>, UserScopedRepository<SelfAssessmentItem> {

    List<SelfAssessmentItem> findByUser_IdAndDream_Id(Long userId, Long dreamId);

    List<SelfAssessmentItem> findByUser_IdAndDream_IdAndArchivedFalse(Long userId, Long dreamId);

    /** BR-62: how many high-relevance weaknesses are being learned at once, across every dream. */
    long countByUser_IdAndArchivedFalseAndKindAndRelevanceAndCoverMethod(
            Long userId, StrengthKind kind, Relevance relevance, GapCoverMethod coverMethod);

    /**
     * V81 (FR-81-19): important gaps with no way to cover them yet, on dreams that are
     * not archived, as the Strengths and Gaps profile counts them (V79).
     */
    @Query("""
            select i from SelfAssessmentItem i join fetch i.dream d
            where i.user.id = :userId and i.archived = false and d.archived = false
              and i.kind = com.visionmapping.entity.enums.StrengthKind.WEAKNESS
              and i.relevance = com.visionmapping.entity.enums.Relevance.HIGH
              and i.coverMethod is null
            order by d.id, i.id
            """)
    List<SelfAssessmentItem> findUncoveredGaps(@Param("userId") Long userId);
}
