package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.List;

/** V134 (FR-134-14): what AI found in the text. Nothing of it is saved. */
public record SituationProposalsResponse(List<Fact> facts) {
    public SituationProposalsResponse {
        facts = Copies.list(facts);
    }

    /**
     * One fact. {@code kind} is a kind of row, or {@code CURRENT_ROLE} or {@code BACKGROUND} for the fields of those
     * parts. {@code evidence} are the words of the text it came from.
     */
    public record Fact(String kind, String title, String organisation, String details, LocalDate startDate, LocalDate endDate,
                       String evidence) {
    }
}
