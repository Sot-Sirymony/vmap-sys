package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.ModuleStage;
import com.visionmapping.entity.enums.ModuleStatus;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * FR-72. An empty fields list means existing data proves the exercise:
 * requirementMessage then says what is still missing, or is null once it is met.
 */
public record LearningModuleDetailResponse(
        Integer number,
        Integer position,
        ModuleStage stage,
        String title,
        String summary,
        String guidance,
        String exerciseInstructions,
        String linkPath,
        List<Field> fields,
        List<Map<String, String>> rows,
        String requirementMessage,
        ModuleStatus status,
        Instant completedAt,
        // V9 (v0.1 FR-11): the coach's rating of the saved exercise, or null.
        Integer coachRating,
        String coachFeedback,
        String coachName,
        Instant coachRatedAt,
        // V66 (D-66-8, GS-FR-19): the module's action step and when it was ticked, or null.
        String actionStep,
        Instant actionDoneAt,
        // V68 (GM-FR-01): the action step note; owner only, never in coach views or the AI context.
        String actionNote
) {

    /** The detail as in V66, with no action step note. */
    public LearningModuleDetailResponse(Integer number, Integer position, ModuleStage stage, String title, String summary,
            String guidance, String exerciseInstructions, String linkPath, List<Field> fields, List<Map<String, String>> rows,
            String requirementMessage, ModuleStatus status, Instant completedAt, Integer coachRating, String coachFeedback,
            String coachName, Instant coachRatedAt, String actionStep, Instant actionDoneAt) {
        this(number, position, stage, title, summary, guidance, exerciseInstructions, linkPath, fields, rows, requirementMessage,
                status, completedAt, coachRating, coachFeedback, coachName, coachRatedAt, actionStep, actionDoneAt, null);
    }

    /** The detail before V66. */
    public LearningModuleDetailResponse(Integer number, Integer position, ModuleStage stage, String title, String summary,
            String guidance, String exerciseInstructions, String linkPath, List<Field> fields, List<Map<String, String>> rows,
            String requirementMessage, ModuleStatus status, Instant completedAt, Integer coachRating, String coachFeedback,
            String coachName, Instant coachRatedAt) {
        this(number, position, stage, title, summary, guidance, exerciseInstructions, linkPath, fields, rows, requirementMessage,
                status, completedAt, coachRating, coachFeedback, coachName, coachRatedAt, null, null, null);
    }

    public LearningModuleDetailResponse {
        fields = Copies.list(fields);
        rows = Copies.list(rows);
    }


    public record Field(String key, String label, String type) {
    }
}
