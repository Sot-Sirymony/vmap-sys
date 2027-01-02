package com.visionmapping.service;

import com.visionmapping.dto.response.PlanNamesResponse;
import com.visionmapping.dto.response.PlanNamesResponse.PlanName;
import com.visionmapping.repository.DreamRepository;
import com.visionmapping.repository.GoalRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionAreaRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import java.util.Comparator;
import java.util.List;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V130 (FR-130-08): the caller's own names and links, one query for each level. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PlanNamesService {

    private final VisionAreaRepository visionAreaRepository;
    private final DreamRepository dreamRepository;
    private final GoalRepository goalRepository;
    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;
    private final EntityLookup lookup;

    public PlanNamesResponse names() {
        Long userId = lookup.userId();
        return new PlanNamesResponse(
                named(visionAreaRepository.findByUser_IdAndArchivedFalse(userId), area -> new PlanName(area.getId(),
                        area.getCode(), area.getName(), null, area.getStatus().name())),
                named(dreamRepository.findByUser_IdAndArchivedFalse(userId), dream -> new PlanName(dream.getId(),
                        dream.getCode(), dream.getTitle(), dream.getVisionArea().getId(), dream.getStatus().name())),
                named(goalRepository.findByUser_IdAndArchivedFalse(userId), goal -> new PlanName(goal.getId(),
                        goal.getCode(), goal.getTitle(), goal.getDream() == null ? null : goal.getDream().getId(),
                        goal.getStatus().name())),
                named(visionStepRepository.findByUser_IdAndArchivedFalse(userId), step -> new PlanName(step.getId(),
                        step.getCode(), step.getTitle(), step.getGoal().getId(), step.getStatus().name())),
                named(taskItemRepository.findByUser_IdAndArchivedFalse(userId), task -> new PlanName(task.getId(),
                        task.getCode(), task.getTitle(), task.getStep().getId(), task.getStatus().name())));
    }

    private static <T> List<PlanName> named(List<T> records, Function<T, PlanName> name) {
        return records.stream().map(name).sorted(Comparator.comparing(PlanName::id)).toList();
    }
}
