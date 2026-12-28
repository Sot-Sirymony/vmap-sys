package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.RequestAnswer;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** V106 (FR-106-02, FR-106-04): an answer, "What did they say?", and the new date for "Not now". */
public record AnswerRequest(@NotNull RequestAnswer answer, @Size(max = 2000) String note, LocalDate followUpDate) {
}
