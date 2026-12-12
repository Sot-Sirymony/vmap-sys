package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.SnoozeRecordType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;

/** V48 (FR-48-13): put a row of Follow-ups due off until a later date. */
public record SnoozeRequest(@NotNull SnoozeRecordType type, @NotNull @Positive Long recordId, @NotNull LocalDate until) {
}
