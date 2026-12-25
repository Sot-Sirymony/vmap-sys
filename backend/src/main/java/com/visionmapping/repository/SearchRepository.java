package com.visionmapping.repository;

import com.visionmapping.entity.VisionArea;
import java.util.List;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/**
 * V98 (D-98-4): one narrow query for each kind Search can find. Each one reads
 * only the person's own active records (NFR-98-02, FR-98-25) and only the
 * columns the window shows. The exact code comes first, then titles that begin
 * with the text, then the rest by title.
 */
public interface SearchRepository extends Repository<VisionArea, Long> {

    /** Vision areas stand on their own. */
    @Query("""
            select new com.visionmapping.repository.SearchHit(a.id, a.code, a.name, cast(null as string))
            from VisionArea a
            where a.user.id = :userId and a.archived = false
              and (lower(a.name) like :#{#text.anywhere} escape '!'
                or lower(a.code) like :#{#text.anywhere} escape '!')
              and (:includeHidden = true or (a.hidden = false))
            order by case when lower(a.code) = :#{#text.exact} then 0
                       when lower(a.name) like :#{#text.atStart} escape '!' then 1 else 2 end,
                     lower(a.name), a.id
            """)
    List<SearchHit> findVisionAreas(@Param("userId") Long userId, @Param("text") SearchText text, Limit limit,
            @Param("includeHidden") boolean includeHidden);

    /** Dreams, with their vision area. */
    @Query("""
            select new com.visionmapping.repository.SearchHit(d.id, d.code, d.title, visionArea.name)
            from Dream d
                left join d.visionArea visionArea
            where d.user.id = :userId and d.archived = false
              and (lower(d.title) like :#{#text.anywhere} escape '!'
                or lower(d.code) like :#{#text.anywhere} escape '!')
              and (:includeHidden = true or (d.hidden = false and d.visionArea.hidden = false))
            order by case when lower(d.code) = :#{#text.exact} then 0
                       when lower(d.title) like :#{#text.atStart} escape '!' then 1 else 2 end,
                     lower(d.title), d.id
            """)
    List<SearchHit> findDreams(@Param("userId") Long userId, @Param("text") SearchText text, Limit limit,
            @Param("includeHidden") boolean includeHidden);

    /** Goals, with their dream. */
    @Query("""
            select new com.visionmapping.repository.SearchHit(g.id, g.code, g.title, dream.title)
            from Goal g
                left join g.dream dream
            where g.user.id = :userId and g.archived = false
              and (lower(g.title) like :#{#text.anywhere} escape '!'
                or lower(g.code) like :#{#text.anywhere} escape '!')
              and (:includeHidden = true or (g.hidden = false and g.dream.hidden = false and g.dream.visionArea.hidden = false))
            order by case when lower(g.code) = :#{#text.exact} then 0
                       when lower(g.title) like :#{#text.atStart} escape '!' then 1 else 2 end,
                     lower(g.title), g.id
            """)
    List<SearchHit> findGoals(@Param("userId") Long userId, @Param("text") SearchText text, Limit limit,
            @Param("includeHidden") boolean includeHidden);

    /** Steps, with their goal. */
    @Query("""
            select new com.visionmapping.repository.SearchHit(s.id, s.code, s.title, goal.title)
            from VisionStep s
                left join s.goal goal
            where s.user.id = :userId and s.archived = false
              and (lower(s.title) like :#{#text.anywhere} escape '!'
                or lower(s.code) like :#{#text.anywhere} escape '!')
              and (:includeHidden = true or (s.hidden = false and s.goal.hidden = false and s.goal.dream.hidden = false and s.goal.dream.visionArea.hidden = false))
            order by case when lower(s.code) = :#{#text.exact} then 0
                       when lower(s.title) like :#{#text.atStart} escape '!' then 1 else 2 end,
                     lower(s.title), s.id
            """)
    List<SearchHit> findSteps(@Param("userId") Long userId, @Param("text") SearchText text, Limit limit,
            @Param("includeHidden") boolean includeHidden);

    /** Tasks, with their step. */
    @Query("""
            select new com.visionmapping.repository.SearchHit(t.id, t.code, t.title, step.title)
            from TaskItem t
                left join t.step step
            where t.user.id = :userId and t.archived = false
              and (lower(t.title) like :#{#text.anywhere} escape '!'
                or lower(t.code) like :#{#text.anywhere} escape '!')
              and (:includeHidden = true or (t.hidden = false and t.step.hidden = false and t.step.goal.hidden = false and t.step.goal.dream.hidden = false
                  and t.step.goal.dream.visionArea.hidden = false))
            order by case when lower(t.code) = :#{#text.exact} then 0
                       when lower(t.title) like :#{#text.atStart} escape '!' then 1 else 2 end,
                     lower(t.title), t.id
            """)
    List<SearchHit> findTasks(@Param("userId") Long userId, @Param("text") SearchText text, Limit limit,
            @Param("includeHidden") boolean includeHidden);

    /** Obstacles, with the nearest plan item they block. */
    @Query("""
            select new com.visionmapping.repository.SearchHit(o.id, cast(null as string), o.title, coalesce(relatedTask.title, relatedStep.title, relatedGoal.title, relatedDream.title))
            from Obstacle o
                left join o.relatedTask relatedTask
                left join o.relatedStep relatedStep
                left join o.relatedGoal relatedGoal
                left join o.relatedDream relatedDream
            where o.user.id = :userId and o.archived = false
              and (lower(o.title) like :#{#text.anywhere} escape '!')
            order by case when lower(o.title) like :#{#text.atStart} escape '!' then 1 else 2 end,
                     lower(o.title), o.id
            """)
    List<SearchHit> findObstacles(@Param("userId") Long userId, @Param("text") SearchText text, Limit limit);

    /** People, with the nearest plan item they help with, or else their organization or role. */
    @Query("""
            select new com.visionmapping.repository.SearchHit(p.id, p.code, p.name, coalesce(relatedTask.title, relatedStep.title, relatedGoal.title, relatedDream.title,
                p.organization, p.role))
            from Partner p
                left join p.relatedTask relatedTask
                left join p.relatedStep relatedStep
                left join p.relatedGoal relatedGoal
                left join p.relatedDream relatedDream
            where p.user.id = :userId and p.archived = false
              and (lower(p.name) like :#{#text.anywhere} escape '!'
                or lower(p.code) like :#{#text.anywhere} escape '!')
            order by case when lower(p.code) = :#{#text.exact} then 0
                       when lower(p.name) like :#{#text.atStart} escape '!' then 1 else 2 end,
                     lower(p.name), p.id
            """)
    List<SearchHit> findPartners(@Param("userId") Long userId, @Param("text") SearchText text, Limit limit);

    /** Resources, with the person behind them. Their own reference code counts too. */
    @Query("""
            select new com.visionmapping.repository.SearchHit(h.id, h.code, h.name, partner.name)
            from Helper h
                left join h.partner partner
            where h.user.id = :userId and h.archived = false
              and (lower(h.name) like :#{#text.anywhere} escape '!'
                or lower(h.code) like :#{#text.anywhere} escape '!'
                or lower(h.referenceCode) like :#{#text.anywhere} escape '!')
            order by case when lower(h.code) = :#{#text.exact} then 0
                       when lower(h.name) like :#{#text.atStart} escape '!' then 1 else 2 end,
                     lower(h.name), h.id
            """)
    List<SearchHit> findResources(@Param("userId") Long userId, @Param("text") SearchText text, Limit limit);

    /** Messages by their subject, with the person they are for. */
    @Query("""
            select new com.visionmapping.repository.SearchHit(m.id, cast(null as string), m.subject, coalesce(partner.name, m.audience))
            from CommunicationMessage m
                left join m.partner partner
            where m.user.id = :userId and m.archived = false
              and (lower(m.subject) like :#{#text.anywhere} escape '!')
            order by case when lower(m.subject) like :#{#text.atStart} escape '!' then 1 else 2 end,
                     lower(m.subject), m.id
            """)
    List<SearchHit> findMessages(@Param("userId") Long userId, @Param("text") SearchText text, Limit limit);
}
