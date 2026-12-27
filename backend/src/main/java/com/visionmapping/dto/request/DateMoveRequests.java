package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.MoveKind;
import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** V112 (FR-112-08): moving the dates of a branch, saving several dates at once, and undoing either. */
public final class DateMoveRequests {

    /** The most days one move may go forward or back. */
    public static final int MAX_DAYS = 3660;
    /** The most dates one request may set. */
    public static final int MAX_DATES = 200;

    private DateMoveRequests() {
    }

    /** One record of the plan. */
    public record MoveRef(@NotNull MoveKind kind, @NotNull @Positive Long id) {
    }

    /**
     * What moves and how far: give either {@code days} or {@code toDate}. With
     * {@code toDate}, the item's own end date lands on that day when
     * {@code anchorItem}, else the first open date of what moves does.
     * {@code include} and {@code extend} answer a date that did not fit: move
     * that item too, or give that parent a later end date.
     */
    public record Move(@NotNull MoveKind kind, @NotNull @Positive Long itemId, boolean withChildren,
                       @Nullable @Min(-MAX_DAYS) @Max(MAX_DAYS) Integer days, @Nullable LocalDate toDate,
                       boolean anchorItem, boolean onlyLate,
                       @Nullable @Size(max = MAX_DATES) List<@Valid @NotNull MoveRef> include,
                       @Nullable @Size(max = MAX_DATES) List<@Valid @NotNull MoveRef> extend) {

        public Move {
            include = Copies.list(include);
            extend = Copies.list(extend);
        }

        /** {@code include}, empty when it was left out. */
        public List<MoveRef> included() {
            return include == null ? List.of() : include;
        }

        /** {@code extend}, empty when it was left out. */
        public List<MoveRef> extended() {
            return extend == null ? List.of() : extend;
        }
    }

    /** One date to set; a start date left out stays as it is. */
    public record NewDate(@NotNull MoveKind kind, @NotNull @Positive Long id, @Nullable LocalDate startDate,
                          @NotNull LocalDate endDate) {
    }

    /** Several dates, saved together or not at all. */
    public record Dates(@NotEmpty @Size(max = MAX_DATES) List<@Valid @NotNull NewDate> items) {

        public Dates {
            items = Copies.list(items);
        }
    }

    /** The {@code undoToken} of an earlier answer, unchanged. */
    public record UndoMove(@NotBlank @Size(max = 200_000) String undoToken) {
    }
}
