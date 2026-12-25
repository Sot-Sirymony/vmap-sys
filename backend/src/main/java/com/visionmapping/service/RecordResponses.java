package com.visionmapping.service;

import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.mapper.VisionMappingMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * V103 (FR-103-04): a record as the other endpoints answer it, read now and
 * not from the cache. It stands here for the overrun notes of goals and dreams.
 */
@Component
@RequiredArgsConstructor
public class RecordResponses {

    private final VisionMappingMapper mapper;
    private final GoalService goalService;
    private final DreamService dreamService;

    public Object of(Object record) {
        if (record instanceof TaskItem task) {
            return mapper.toResponse(task);
        }
        if (record instanceof VisionStep step) {
            return mapper.toResponse(step);
        }
        if (record instanceof Goal goal) {
            return goalService.toResponse(goal);
        }
        if (record instanceof Dream dream) {
            return dreamService.toResponse(dream);
        }
        if (record instanceof Obstacle obstacle) {
            return mapper.toResponse(obstacle);
        }
        if (record instanceof Partner partner) {
            return mapper.toResponse(partner);
        }
        throw new IllegalArgumentException("Not a plan record");
    }
}
