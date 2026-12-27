package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.MoveKind;
import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V112 (FR-112-08): what a move does or did. A preview has {@code saved} false
 * and no {@code undoToken}; a save that is refused has {@code saved} false and
 * names the items in the way in {@code conflicts}.
 */
public record DateMoveResponse(boolean saved, int days, @Nullable LocalDate lastDay, List<MovedItem> items,
                               List<LeftOut> leftOut, List<Conflict> conflicts,
                               @Nullable LocalDate commitmentStartDate, @Nullable String undoToken) {

    public DateMoveResponse {
        items = Copies.list(items);
        leftOut = Copies.list(leftOut);
        conflicts = Copies.list(conflicts);
    }

    /** One record with its dates before and after. */
    public record MovedItem(MoveKind kind, Long id, String title, @Nullable LocalDate fromStart, @Nullable LocalDate toStart,
                       @Nullable LocalDate fromEnd, @Nullable LocalDate toEnd) {
    }

    /** A record of the branch whose dates stay. */
    public record LeftOut(MoveKind kind, Long id, String title, Reason reason) {
    }

    public enum Reason {
        FINISHED,
        NO_DATE,
        NOT_LATE
    }

    /**
     * A child that would end after its parent. With {@code blocking} the parent
     * is the one that moved, and nothing can be saved until the person picks a
     * way; else the child moved past its parent, which is allowed.
     */
    public record Conflict(boolean blocking, Side parent, Side child, boolean fixedSchedule, boolean canExtend,
                           boolean canInclude) {
    }

    /** One side of a conflict, with its end date after the move. */
    public record Side(MoveKind kind, Long id, String title, LocalDate endDate) {
    }

    /** What an Undo put back, and what it left because it was changed after the move. */
    public record MoveUndone(int restored, List<Kept> kept) {

        public MoveUndone {
            kept = Copies.list(kept);
        }
    }

    /** A record left as it is, with its present dates. */
    public record Kept(MoveKind kind, Long id, String title, @Nullable LocalDate startDate, @Nullable LocalDate endDate) {
    }
}
