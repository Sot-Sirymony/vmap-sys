package com.visionmapping.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * V19 RM-FR-16 to RM-FR-31: a saved report. status is DRAFT or FINAL. A
 * draft's period dates are set only for CUSTOM; a final report's always.
 * verified is null for a draft, and for a final report says whether its
 * snapshot matched its checksum (RM-NFR-04). report is the Summary (live for a
 * draft, frozen for a final report), left out of the list.
 * V51 FR-51-01, FR-51-03: seriesId groups reports into a series; sharing
 * says who can see the report, in the list and on one report.
 */
public record SavedReportResponse(
        Long id,
        String code,
        String name,
        String status,
        boolean archived,
        String scopeKind,
        Long areaId,
        Long dreamId,
        String scopeLabel,
        String periodKind,
        LocalDate periodFrom,
        LocalDate periodTo,
        ManagementReportResponse.Filters filters,
        Commentary commentary,
        String language,
        // The chosen comparison, or null for automatic (the latest final report on the scope); fixed once final.
        Long compareToReportId,
        // V19 RM-FR-39: the sections the files include, remembered per report.
        List<String> sections,
        Instant finalizedAt,
        Instant createdAt,
        Instant updatedAt,
        Boolean verified,
        ManagementReportResponse report,
        Long seriesId,
        @JsonInclude(JsonInclude.Include.NON_NULL) Sharing sharing
) {

    public SavedReportResponse {
        sections = Copies.list(sections);
    }

    /**
     * V51 FR-51-03: who can see a report now. openLinks counts links neither
     * stopped nor past their end; views adds up their views. An expired or
     * stopped link does not count.
     */
    public record Sharing(int openLinks, int views, boolean coach) {

        public static final Sharing NONE = new Sharing(0, 0, false);
    }

    /** RM-FR-26: the four sections, "Nothing needed" and a note per goal id. */
    public record Commentary(String highlights, String risks, String decisionsNeeded, boolean nothingNeeded, String nextFocus,
                             Map<Long, String> goalNotes) {

        public Commentary {
            goalNotes = Copies.map(goalNotes);
        }
    }
}
