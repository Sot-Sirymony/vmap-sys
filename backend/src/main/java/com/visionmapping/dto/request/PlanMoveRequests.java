package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.RecordKind;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** V115: moving a goal, step or task to another parent, and undoing it. */
public final class PlanMoveRequests {

    private PlanMoveRequests() {
    }

    /** {@code parentId}: a dream for a goal, a goal for a step, a step for a task. */
    public record PlanMove(@NotNull RecordKind kind, @NotNull @Positive Long itemId, @NotNull @Positive Long parentId) {
    }

    /** The {@code undo} text of an earlier answer, unchanged. */
    public record PlanMoveUndo(@NotBlank @Size(max = 20000) String undo) {
    }
}
