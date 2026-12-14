package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * V11 (PB-FR-08): the dream's clarifying questions answered so far, at most
 * three. V56 (FR-56-07, FR-56-17): parts lists the dream parts that are not
 * clear yet, most important first, so the first question is about the first
 * of them; the server keeps only parts its own clarity check finds unclear.
 */
public record PlanClarifyRequest(
        @Size(max = 3) List<@NotNull @Valid PlanClarification> answers,
        @Size(max = 4) List<@NotNull @Pattern(regexp = "TITLE|WHY_IMPORTANT|SUCCESS_DEFINITION|TARGET_DATE") String> parts) {
    public PlanClarifyRequest {
        answers = Copies.list(answers);
        parts = Copies.list(parts);
    }
}
