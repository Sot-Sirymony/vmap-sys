package com.visionmapping.dto.request;

import com.visionmapping.entity.enums.SituationEntryKind;
import com.visionmapping.entity.enums.SituationSource;
import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * V134 (FR-134-01 to 05): one part of My situation as it should be after the save. Fields and rows of other parts
 * are not read. A row with an id is changed, one without is added, and one left out is removed.
 */
public record SituationPartRequest(
        @Size(max = 200) String roleTitle,
        @Size(max = 200) String organisation,
        LocalDate roleSince,
        @Size(max = 3000) String duties,
        @Size(max = 3000) String background,
        @Size(max = 2000) String tools,
        @Size(max = 2000) String limits,
        @DecimalMin("0.5") @DecimalMax("100.0") BigDecimal hoursPerWeek,
        @Size(max = 60) List<@Valid @NotNull Entry> entries,
        boolean noAi,
        boolean keepPrivate
) {
    public SituationPartRequest {
        entries = Copies.list(entries);
    }

    public record Entry(
            @Positive Long id,
            @NotNull SituationEntryKind kind,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 2000) String details,
            LocalDate startDate,
            LocalDate endDate,
            @Size(max = 1000) String evidence,
            SituationSource source,
            @Positive Long partnerId,
            @Positive Long helperId
    ) {
    }
}
