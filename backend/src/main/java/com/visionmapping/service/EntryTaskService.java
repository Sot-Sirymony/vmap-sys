package com.visionmapping.service;

import com.visionmapping.dto.response.GrowthResponses.EntryTaskResponse;
import com.visionmapping.entity.LeadsToTask;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.enums.EntryTaskKind;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.ChainWeekActionRepository;
import com.visionmapping.repository.CriticismEntryRepository;
import com.visionmapping.repository.FearEntryRepository;
import com.visionmapping.repository.SetbackAttemptRepository;
import com.visionmapping.service.support.EntityLookup;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V107 (FR-107-11 to FR-107-15, BR-107-1, BR-107-3): the task a private entry led to. It is asked for on its own and is
 * not part of the entry's answer, which a coach or a connected app may read too.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class EntryTaskService {

    private final SetbackAttemptRepository setbacks;
    private final CriticismEntryRepository criticism;
    private final ChainWeekActionRepository weekActions;
    private final FearEntryRepository fears;
    private final EntityLookup lookup;

    @Transactional(readOnly = true)
    public List<EntryTaskResponse> tasks(EntryTaskKind kind) {
        Long userId = lookup.userId();
        List<? extends LeadsToTask> entries = switch (kind) {
            case SETBACK -> setbacks.findByUser_IdAndTaskIsNotNull(userId);
            case CRITICISM -> criticism.findByUser_IdAndTaskIsNotNull(userId);
            case WEEK_ACTION -> weekActions.findByUser_IdAndTaskIsNotNull(userId);
            case FEAR -> fears.findByUser_IdAndTaskIsNotNull(userId);
        };
        return entries.stream().map(entry -> response(entry.getId(), entry.getTask())).toList();
    }

    /** Remembers the task, or forgets it when there is none. Neither the task nor the words of the entry change. */
    public void setTask(EntryTaskKind kind, Long id, @Nullable Long taskId) {
        LeadsToTask entry = entry(kind, id);
        TaskItem task = lookup.optionalTask(taskId);
        if (task != null && task.isArchived()) {
            throw new BusinessRuleException("This task is archived. Restore it first.");
        }
        entry.setTask(task);
    }

    private LeadsToTask entry(EntryTaskKind kind, Long id) {
        return switch (kind) {
            case SETBACK -> lookup.ownedBy(setbacks::findById, entry -> entry.getUser().getId(), "Setback", id);
            case CRITICISM -> lookup.ownedBy(criticism::findById, entry -> entry.getUser().getId(), "Criticism entry", id);
            case WEEK_ACTION -> lookup.ownedBy(weekActions::findById, entry -> entry.getUser().getId(), "Week action", id);
            case FEAR -> lookup.ownedBy(fears::findById, entry -> entry.getUser().getId(), "Fear entry", id);
        };
    }

    private static EntryTaskResponse response(Long entryId, TaskItem task) {
        return new EntryTaskResponse(entryId, task.getId(), task.getTitle(), task.getStatus(), task.getDueDate(), task.isArchived());
    }
}
