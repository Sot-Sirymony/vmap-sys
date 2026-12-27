package com.visionmapping.excel;

import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.ExcelImportResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.HelperResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionAreaResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import com.visionmapping.entity.ExcelImport;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.repository.ExcelImportRepository;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.support.ArchiveFilter;
import com.visionmapping.util.Copies;
import com.visionmapping.util.UserScope;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * V108 (FR-108-33, FR-110-10): Undo of an Excel import, for 7 days as for a
 * plan the assistant added (V76). It archives what the import added, never
 * deletes it, so Restore still brings it back. What the person put under an
 * imported record since then goes along, and only after they were told.
 */
@Service
@RequiredArgsConstructor
public class ImportUndoService {

    static final Duration UNDO_WINDOW = Duration.ofDays(7);
    static final String NOTHING_TO_UNDO = "This import can no longer be undone. Archive its items on the vision map.";
    static final String ASK_FIRST = "Something was added under these records since the import. Confirm that it goes along.";
    private static final String UNDO_REASON = "Undone import";
    private static final int FILE_NAME_LENGTH = 255;

    private final ExcelImportRepository imports;
    private final ImportServices services;
    private final PartnerService partnerService;
    private final UserScope userScope;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    /** Kept in the transaction of the import, so there is a way back exactly when there is something to undo. */
    @Nullable
    Long remember(@Nullable String fileName, int records, AddedByImport added) {
        Long userId = userScope.currentUser().getId();
        Instant now = clock.instant();
        imports.deleteByUserIdAndImportedAtBefore(userId, now.minus(UNDO_WINDOW));
        if (records == 0) {
            return null;
        }
        String name = fileName == null || fileName.isBlank() ? "workbook.xlsx" : fileName.substring(Math.max(fileName.lastIndexOf('/'), fileName.lastIndexOf('\\')) + 1);
        return imports.save(ExcelImport.builder()
                .userId(userId)
                .fileName(name.length() > FILE_NAME_LENGTH ? name.substring(0, FILE_NAME_LENGTH) : name)
                .importedAt(now)
                .recordCount(records)
                .addedItems(objectMapper.writeValueAsString(added))
                .build()).getId();
    }

    /** The imports that can still be undone, newest first. One whose records are all archived already is left out. */
    @Transactional(readOnly = true)
    public List<ExcelImportResponse> undoable() {
        List<ExcelImport> recent = imports.findByUserIdAndUndoneAtIsNullAndImportedAtAfterOrderByImportedAtDescIdDesc(
                userScope.currentUser().getId(), clock.instant().minus(UNDO_WINDOW));
        if (recent.isEmpty()) {
            return List.of();
        }
        ActivePlan plan = activePlan();
        List<ExcelImportResponse> answer = new ArrayList<>();
        for (ExcelImport item : recent) {
            WhatGoes goes = whatGoes(read(item), plan);
            if (!goes.isEmpty()) {
                answer.add(new ExcelImportResponse(item.getId(), item.getFileName(), item.getImportedAt(), item.getImportedAt().plus(UNDO_WINDOW),
                        item.getRecordCount(), goes.addedSince()));
            }
        }
        return answer;
    }

    /** Archives what the import added. {@code includeNewer} says the person knows that newer records under it go too. */
    @Transactional
    public void undo(Long id, boolean includeNewer) {
        ExcelImport item = imports.findByIdAndUserIdAndUndoneAtIsNullAndImportedAtAfter(id, userScope.currentUser().getId(),
                clock.instant().minus(UNDO_WINDOW)).orElseThrow(() -> new ResourceNotFoundException(NOTHING_TO_UNDO));
        AddedByImport added = read(item);
        WhatGoes goes = whatGoes(added, activePlan());
        if (goes.addedSince() > 0 && !includeNewer) {
            throw new StateConflictException(ASK_FIRST);
        }
        added.links().forEach(link -> services.obstacles().removeHelper(link.obstacleId(), link.helperId()));
        goes.obstacles().forEach(services.obstacles()::archiveObstacle);
        goes.helpers().forEach(services.helpers()::archiveHelper);
        goes.partners().forEach(partnerService::archivePartner);
        goes.tasks().forEach(taskId -> services.tasks().archiveTask(taskId, UNDO_REASON));
        goes.steps().forEach(stepId -> services.steps().archiveStep(stepId, false, UNDO_REASON));
        goes.goals().forEach(goalId -> services.goals().archiveGoal(goalId, UNDO_REASON));
        goes.dreams().forEach(dreamId -> services.dreams().archiveDream(dreamId, UNDO_REASON));
        goes.areas().forEach(services.visionAreas()::archiveVisionArea);
        item.setUndoneAt(clock.instant());
    }

    private record ActivePlan(List<VisionAreaResponse> areas, List<DreamResponse> dreams, List<GoalResponse> goals, List<VisionStepResponse> steps,
                              List<TaskItemResponse> tasks, Set<Long> obstacles, Set<Long> helpers, Set<Long> partners) {

        private ActivePlan {
            areas = Copies.list(areas);
            dreams = Copies.list(dreams);
            goals = Copies.list(goals);
            steps = Copies.list(steps);
            tasks = Copies.list(tasks);
            obstacles = Copies.set(obstacles);
            helpers = Copies.set(helpers);
            partners = Copies.set(partners);
        }
    }

    private ActivePlan activePlan() {
        ArchiveFilter active = ArchiveFilter.ACTIVE_ONLY;
        return new ActivePlan(services.visionAreas().listVisionAreas(active), services.dreams().listDreams(active), services.goals().listGoals(active),
                services.steps().listSteps(active), services.tasks().listTasks(active),
                ids(services.obstacles().listObstacles(active), ObstacleResponse::id),
                ids(services.helpers().listActiveHelpers(), HelperResponse::id),
                ids(partnerService.listPartners(Pageable.unpaged(), active, null).getContent(), PartnerResponse::id));
    }

    private static <T> Set<Long> ids(Collection<T> items, Function<T, Long> id) {
        return new HashSet<>(items.stream().map(id).toList());
    }

    /**
     * What an undo archives now. Of the plan only the topmost records are named:
     * archiving one takes everything below it along, in one group.
     */
    private record WhatGoes(List<Long> areas, List<Long> dreams, List<Long> goals, List<Long> steps, List<Long> tasks, List<Long> obstacles,
                            List<Long> helpers, List<Long> partners, int addedSince) {

        private WhatGoes {
            areas = Copies.list(areas);
            dreams = Copies.list(dreams);
            goals = Copies.list(goals);
            steps = Copies.list(steps);
            tasks = Copies.list(tasks);
            obstacles = Copies.list(obstacles);
            helpers = Copies.list(helpers);
            partners = Copies.list(partners);
        }

        private boolean isEmpty() {
            return areas.isEmpty() && dreams.isEmpty() && goals.isEmpty() && steps.isEmpty() && tasks.isEmpty() && obstacles.isEmpty()
                    && helpers.isEmpty();
        }
    }

    private static WhatGoes whatGoes(AddedByImport added, ActivePlan plan) {
        Level areas = Level.of(plan.areas(), VisionAreaResponse::id, area -> null, added.areas(), Set.of());
        Level dreams = Level.of(plan.dreams(), DreamResponse::id, DreamResponse::visionAreaId, added.dreams(), areas.going());
        Level goals = Level.of(plan.goals(), GoalResponse::id, GoalResponse::dreamId, added.goals(), dreams.going());
        Level steps = Level.of(plan.steps(), VisionStepResponse::id, VisionStepResponse::goalId, added.steps(), goals.going());
        Level tasks = Level.of(plan.tasks(), TaskItemResponse::id, TaskItemResponse::stepId, added.tasks(), steps.going());
        return new WhatGoes(areas.topmost(), dreams.topmost(), goals.topmost(), steps.topmost(), tasks.topmost(),
                added.obstacles().stream().filter(plan.obstacles()::contains).toList(),
                added.helpers().stream().filter(plan.helpers()::contains).toList(),
                added.partners().stream().filter(plan.partners()::contains).toList(),
                dreams.addedSince() + goals.addedSince() + steps.addedSince() + tasks.addedSince());
    }

    /** One level of the plan: what goes, which of it goes on its own account, and how much the import did not add. */
    private record Level(Set<Long> going, List<Long> topmost, int addedSince) {

        private Level {
            going = Copies.set(going);
            topmost = Copies.list(topmost);
        }

        private static <T> Level of(List<T> items, Function<T, Long> id, Function<T, @Nullable Long> parent, List<Long> added, Set<Long> parentsGoing) {
            Set<Long> imported = Set.copyOf(added);
            Set<Long> going = new HashSet<>();
            List<Long> topmost = new ArrayList<>();
            int addedSince = 0;
            for (T item : items) {
                Long itemId = id.apply(item);
                Long parentId = parent.apply(item);
                boolean below = parentId != null && parentsGoing.contains(parentId);
                boolean mine = imported.contains(itemId);
                if (below || mine) {
                    going.add(itemId);
                }
                if (mine && !below) {
                    topmost.add(itemId);
                }
                if (below && !mine) {
                    addedSince++;
                }
            }
            return new Level(going, topmost, addedSince);
        }
    }

    private AddedByImport read(ExcelImport item) {
        try {
            return objectMapper.readValue(item.getAddedItems(), AddedByImport.class);
        } catch (JacksonException exception) {
            throw new IllegalStateException("A stored import record could not be read", exception);
        }
    }
}
