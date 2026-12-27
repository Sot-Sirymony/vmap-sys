package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.RecordKind;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V115 (FR-115-05, FR-115-06): where a moved item stands now, and what changed with it.
 *
 * @param position     its place among the active items of its parent, from 1
 * @param count        how many active items the parent has
 * @param removedLinks the "starts after" links that ended, because both steps no longer share a goal
 * @param later        set when the item ends after its new parent
 * @param parents      the old and the new parent, with their progress before and after
 * @param undo         what to send back to undo the move; null in the answer to an Undo
 */
public record PlanMoveResponse(RecordKind kind, Long id, Long parentId, String parentTitle, int position, int count,
                               List<RemovedLink> removedLinks, @Nullable LaterThanParent later, List<MovedParent> parents,
                               @Nullable String undo) {

    public PlanMoveResponse {
        removedLinks = Copies.list(removedLinks);
        parents = Copies.list(parents);
    }

    /** {@code title} no longer starts after {@code afterTitle}. */
    public record RemovedLink(Long stepId, String title, Long afterStepId, String afterTitle) {
    }

    public record LaterThanParent(LocalDate date, LocalDate parentDate) {
    }

    /** {@code reopened}: it was Completed, and is In progress again because unfinished work arrived. */
    public record MovedParent(RecordKind kind, Long id, String title, BigDecimal progressBefore, BigDecimal progressAfter,
                              boolean reopened) {
    }
}
