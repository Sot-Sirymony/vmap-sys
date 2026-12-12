package com.visionmapping.repository;

import com.visionmapping.entity.ContactLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V44 (FR-20, FR-23): contact logs, always for one user. */
public interface ContactLogRepository extends JpaRepository<ContactLog, Long> {

    /** One partner's contacts, newest first. */
    @Query("""
            select c from ContactLog c
            where c.user.id = :userId and c.partner.id = :partnerId and c.archived = false
            order by c.occurredOn desc, c.id desc
            """)
    List<ContactLog> findForPartner(@Param("userId") Long userId, @Param("partnerId") Long partnerId);

    java.util.Optional<ContactLog> findByIdAndUser_Id(Long id, Long userId);
}
