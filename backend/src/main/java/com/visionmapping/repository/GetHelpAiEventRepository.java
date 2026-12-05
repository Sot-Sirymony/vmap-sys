package com.visionmapping.repository;

import com.visionmapping.entity.GetHelpAiEvent;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** V40 (BRD 40, section 6): the Get help assistant's counts. */
public interface GetHelpAiEventRepository extends JpaRepository<GetHelpAiEvent, Long> {

    /** GA-NFR-02: the calls one participant made for one mode and one obstacle (or dialog run) since a time. */
    long countByUserIdAndModeAndLimitKeyAndEventAndCreatedAtGreaterThanEqual(Long userId, String mode, String limitKey, String event,
                                                                            Instant from);

    /** Per mode and event, since a time. */
    @Query("""
            select e.mode, e.event, count(e) from GetHelpAiEvent e
            where e.createdAt >= :from and e.rule is null
            group by e.mode, e.event
            """)
    List<Object[]> modeTotals(Instant from);

    /** Per rule and event (answer or check failures), since a time. */
    @Query("""
            select e.rule, e.event, count(e) from GetHelpAiEvent e
            where e.createdAt >= :from and e.rule is not null
            group by e.rule, e.event
            """)
    List<Object[]> ruleTotals(Instant from);
}
