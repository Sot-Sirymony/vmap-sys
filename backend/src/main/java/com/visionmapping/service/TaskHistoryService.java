package com.visionmapping.service;

import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.dto.response.TaskActivityResponse;
import com.visionmapping.entity.ProgressLog;
import com.visionmapping.repository.ProgressLogRepository;
import com.visionmapping.repository.TaskStatusChangeRepository;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import com.visionmapping.service.support.EntityLookup;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.visionmapping.dto.response.PagedResponse;
import com.visionmapping.util.Pageables;
import java.util.Set;
import org.springframework.data.domain.Pageable;

/** V27: a task's status history (SR-FR-06), newest last. */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class TaskHistoryService {

    private final EntityLookup lookup;
    private final TaskStatusChangeRepository repository;
    private final ProgressLogRepository progressLogs;

    public List<StreamlineResponses.StatusChange> history(Long taskId) {
        TaskItem task = lookup.task(taskId);
        return repository.findByTask_IdAndUser_IdOrderByChangedAtAscIdAsc(task.getId(), lookup.userId()).stream()
                .map(change -> new StreamlineResponses.StatusChange(change.getFromStatus(), change.getToStatus(), change.getChangedAt()))
                .toList();
    }

    /** V33 (D-33-10): status changes sort by when they happened. */
    static final Set<String> HISTORY_SORTS = Set.of("changedAt");

    /** V33 (D-33-9): one page of a task's status changes, the caller's own task only. */
    @Transactional(readOnly = true)
    public PagedResponse<StreamlineResponses.StatusChange> pageHistory(Long taskId, Pageable pageable) {
        TaskItem task = lookup.task(taskId);
        return PagedResponse.from(repository.findByTask_IdAndUser_Id(task.getId(), lookup.userId(), Pageables.whitelist(pageable, HISTORY_SORTS)),
                change -> new StreamlineResponses.StatusChange(change.getFromStatus(), change.getToStatus(), change.getChangedAt()));
    }

    /**
     * BRD 41 (TR-FR-12c): a task's progress entries and status changes, newest
     * first, for the record detail. The caller's own task only (rule 13): the
     * lookup fails with not found for anyone else's task.
     */
    public TaskActivityResponse activity(Long taskId) {
        TaskItem task = lookup.task(taskId);
        Long userId = lookup.userId();
        List<TaskActivityResponse.ProgressEntry> progress = progressLogs.findByRelatedTask_IdAndUser_Id(task.getId(), userId).stream()
                .filter(log -> !log.isArchived())
                .sorted(Comparator.comparing(ProgressLog::getLoggedAt).thenComparing(ProgressLog::getId).reversed())
                .map(log -> new TaskActivityResponse.ProgressEntry(log.getId(), log.getProgressPercentBefore(),
                        log.getProgressPercentAfter(), log.getNote(), log.getLoggedAt()))
                .toList();
        List<TaskActivityResponse.StatusEntry> history = new ArrayList<>(repository.findByTask_IdAndUser_IdOrderByChangedAtAscIdAsc(task.getId(), userId).stream()
                .map(change -> new TaskActivityResponse.StatusEntry(change.getFromStatus(), change.getToStatus(), change.getChangedAt()))
                .toList());
        Collections.reverse(history);
        return new TaskActivityResponse(progress, history);
    }
}
