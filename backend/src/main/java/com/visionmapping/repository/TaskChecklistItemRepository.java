package com.visionmapping.repository;

import com.visionmapping.entity.TaskChecklistItem;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** V44 (FR-03): task checklists. */
public interface TaskChecklistItemRepository extends JpaRepository<TaskChecklistItem, Long> {

    List<TaskChecklistItem> findByTask_IdOrderByPositionAsc(Long taskId);

    /** The checklists of many tasks at once, for counts on lists and boards. */
    @Query("select i from TaskChecklistItem i where i.task.id in :taskIds")
    List<TaskChecklistItem> findByTaskIds(@Param("taskIds") Collection<Long> taskIds);

    /** Every checklist item of a user's tasks, for the "2/3 done" counts. */
    @Query("select i from TaskChecklistItem i join fetch i.task t where t.user.id = :userId")
    List<TaskChecklistItem> findAllForUser(@Param("userId") Long userId);
}
