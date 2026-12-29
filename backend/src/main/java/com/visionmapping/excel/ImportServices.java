package com.visionmapping.excel;

import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.ObstacleService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionAreaService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.money.DreamMoneyService;

/** The services an import reads the plan with and adds records through. */
@org.springframework.stereotype.Component
record ImportServices(VisionAreaService visionAreas, DreamService dreams, GoalService goals, VisionStepService steps, TaskItemService tasks,
                      ObstacleService obstacles, HelperService helpers, DreamMoneyService money) {
}
