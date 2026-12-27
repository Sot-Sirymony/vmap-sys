package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.ModuleStage;
import com.visionmapping.entity.enums.ModuleStatus;
import java.time.Instant;

public record LearningModuleSummaryResponse(
        Integer number,
        Integer position,
        ModuleStage stage,
        String title,
        String summary,
        ModuleStatus status,
        Instant completedAt,
        // V66 (D-66-8, GS-FR-19): the module's action step and when it was ticked, or null.
        String actionStep,
        Instant actionDoneAt,
        // V107 (FR-107-33): the module is open and the user's plan already proves it, so one press finishes it.
        boolean planShowsIt
) {

    /** The summary before V66. */
    public LearningModuleSummaryResponse(Integer number, Integer position, ModuleStage stage, String title, String summary,
            ModuleStatus status, Instant completedAt) {
        this(number, position, stage, title, summary, status, completedAt, null, null, false);
    }
}
