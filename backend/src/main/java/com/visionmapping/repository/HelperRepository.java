package com.visionmapping.repository;

import com.visionmapping.entity.Helper;
import com.visionmapping.entity.enums.ObstacleType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V38: the user's obstacle helpers (D-38-1). */
public interface HelperRepository extends JpaRepository<Helper, Long>, CodedRepository<Helper> {

    /**
     * D-38-8: one page of helpers, optionally one category and a search term.
     * The caller passes an already lower-cased term wrapped in % wildcards, or null.
     * V38.3: {@code obstacleId}, when given, keeps only the helpers on that obstacle.
     */
    @Query("""
            select h from Helper h
            where h.user.id = :userId
              and (:includeArchived = true or h.archived = false)
              and (:category is null or h.category = :category)
              and (:resourcesOnly = false or h.kind not in (
                com.visionmapping.entity.enums.HelperKind.PERSON, com.visionmapping.entity.enums.HelperKind.ORGANIZATION))
              and (:obstacleId is null or exists (
                select 1 from ObstacleHelper l where l.helper = h and l.obstacle.id = :obstacleId))
              and (:term is null
                or lower(coalesce(h.code, '')) like :term
                or lower(coalesce(h.referenceCode, '')) like :term
                or lower(coalesce(h.name, '')) like :term
                or lower(coalesce(h.details, '')) like :term)
            """)
    Page<Helper> findFiltered(
            @Param("userId") Long userId,
            @Param("includeArchived") boolean includeArchived,
            @Param("category") ObstacleType category,
            @Param("obstacleId") Long obstacleId,
            @Param("term") String term,
            @Param("resourcesOnly") boolean resourcesOnly,
            Pageable pageable);

    /** D-38-2: the helper already standing for this partner, if any (the oldest one). */
    Optional<Helper> findFirstByUser_IdAndPartner_IdOrderByIdAsc(Long userId, Long partnerId);

    /** BR-38-6 and the permanent partner delete: every helper pointing at a partner. */
    List<Helper> findByUser_IdAndArchivedFalse(Long userId);

    List<Helper> findByUser_IdAndPartner_Id(Long userId, Long partnerId);

    /** V38.2: every reference code the user has given a helper, archived ones included. */
    @Query("select h.referenceCode from Helper h where h.user.id = :userId and h.referenceCode is not null")
    List<String> findReferenceCodesByUserId(@Param("userId") Long userId);

    /**
     * D-38-8: helpers per category, for the Helpers pages. V109 (FR-109-03): {@code resourcesOnly} leaves people and
     * organizations out, so the number matches the list of Resources.
     */
    @Query("""
            select h.category, count(h) from Helper h
            where h.user.id = :userId and (:includeArchived = true or h.archived = false)
              and (:resourcesOnly = false or h.kind not in (
                com.visionmapping.entity.enums.HelperKind.PERSON, com.visionmapping.entity.enums.HelperKind.ORGANIZATION))
            group by h.category
            """)
    List<Object[]> countByCategory(@Param("userId") Long userId, @Param("includeArchived") boolean includeArchived,
                                   @Param("resourcesOnly") boolean resourcesOnly);
}
