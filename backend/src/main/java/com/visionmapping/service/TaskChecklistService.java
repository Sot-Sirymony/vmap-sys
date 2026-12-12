package com.visionmapping.service;

import com.visionmapping.dto.request.ChecklistRequest;
import com.visionmapping.dto.response.ChecklistResponse;
import com.visionmapping.entity.TaskChecklistItem;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.TaskChecklistItemRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V44 (FR-03) — a task's checklist ("Task with steps"): up to 10 ordered items,
 * each done or not. It is a checklist inside one task, not plan steps, so it
 * does not change the task's progress (Q-44-2); the app shows "2/3 done".
 */
@Service
@Transactional
@RequiredArgsConstructor
public class TaskChecklistService {

    public static final int MAX_ITEMS = 10;
    static final String TOO_MANY = "A checklist has at most " + MAX_ITEMS + " items.";

    private final EntityLookup lookup;
    private final TaskChecklistItemRepository repository;
    private final Clock clock;

    @Transactional(readOnly = true)
    public ChecklistResponse get(Long taskId) {
        TaskItem task = lookup.task(taskId);
        return response(task.getId(), repository.findByTask_IdOrderByPositionAsc(task.getId()));
    }

    /** Replaces the whole checklist, keeping the done time of items that stay done. */
    public ChecklistResponse replace(Long taskId, ChecklistRequest request) {
        TaskItem task = lookup.task(taskId);
        List<ChecklistRequest.Item> items = request.items() == null ? List.of() : request.items();
        if (items.size() > MAX_ITEMS) {
            throw new BusinessRuleException(TOO_MANY);
        }
        List<TaskChecklistItem> existing = repository.findByTask_IdOrderByPositionAsc(task.getId());
        Map<String, Instant> doneAt = new LinkedHashMap<>();
        existing.stream().filter(item -> item.getDoneAt() != null).forEach(item -> doneAt.putIfAbsent(item.getTitle(), item.getDoneAt()));
        repository.deleteAll(existing);
        repository.flush();
        List<TaskChecklistItem> saved = new ArrayList<>();
        int position = 0;
        for (ChecklistRequest.Item item : items) {
            String title = item.title().strip();
            Instant done = item.done() ? Objects.requireNonNullElseGet(doneAt.get(title), () -> Instant.now(clock)) : null;
            saved.add(repository.save(TaskChecklistItem.builder().task(task).position(position++).title(title).doneAt(done).build()));
        }
        return response(task.getId(), saved);
    }

    /** "Task with steps" from the convert dialog: new items, none done. */
    public void create(TaskItem task, List<String> titles) {
        if (titles.size() > MAX_ITEMS) {
            throw new BusinessRuleException(TOO_MANY);
        }
        int position = 0;
        for (String title : titles) {
            repository.save(TaskChecklistItem.builder().task(task).position(position++).title(title.strip()).build());
        }
    }

    /** The done and total counts of every task of the caller that has a checklist. */
    @Transactional(readOnly = true)
    public List<ChecklistResponse.Count> counts() {
        Map<Long, int[]> counts = new LinkedHashMap<>();
        for (TaskChecklistItem item : repository.findAllForUser(lookup.userId())) {
            int[] count = counts.computeIfAbsent(item.getTask().getId(), id -> new int[2]);
            count[1]++;
            if (item.getDoneAt() != null) {
                count[0]++;
            }
        }
        return counts.entrySet().stream().map(entry -> new ChecklistResponse.Count(entry.getKey(), entry.getValue()[0], entry.getValue()[1])).toList();
    }

    private static ChecklistResponse response(Long taskId, List<TaskChecklistItem> items) {
        List<ChecklistResponse.Item> rows = items.stream()
                .map(item -> new ChecklistResponse.Item(item.getId(), item.getPosition(), item.getTitle(), item.getDoneAt() != null))
                .toList();
        int done = (int) rows.stream().filter(ChecklistResponse.Item::done).count();
        return new ChecklistResponse(taskId, rows, done, rows.size());
    }
}
