package com.visionmapping.repository;

import com.visionmapping.entity.BehaviourEnrolment;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V92 (D-92-4): each person's own choice for the behaviour check. */
public interface BehaviourEnrolmentRepository extends JpaRepository<BehaviourEnrolment, Long> {

    Optional<BehaviourEnrolment> findByUser_Id(Long userId);

    /** FR-92-04: people who agreed to this text and whom the switches allow (Admins only while switch 2 is off). */
    @Query("select count(e) from BehaviourEnrolment e where e.agreed = true and e.textVersion = :version"
            + " and (:everyone = true or e.user.role = :adminRole)")
    long countAgreed(@Param("version") String version, @Param("everyone") boolean everyone,
                     @Param("adminRole") String adminRole);

    /** FR-92-04: of those, people with at least one ready profile. */
    @Query("select count(e) from BehaviourEnrolment e where e.agreed = true and e.textVersion = :version"
            + " and (:everyone = true or e.user.role = :adminRole)"
            + " and exists (select p.id from BehaviourProfile p where p.user = e.user"
            + " and p.state = com.visionmapping.entity.enums.BehaviourProfileState.READY)")
    long countReady(@Param("version") String version, @Param("everyone") boolean everyone,
                    @Param("adminRole") String adminRole);
}
