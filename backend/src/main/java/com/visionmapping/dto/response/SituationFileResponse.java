package com.visionmapping.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.visionmapping.entity.enums.SituationFileKind;
import com.visionmapping.entity.enums.SituationFileType;
import java.time.Instant;

/** V134 (FR-134-10): a kept file. {@code contentBase64} is only in the account's data export (NFR-134-07). */
public record SituationFileResponse(
        Long id,
        SituationFileKind kind,
        String fileName,
        SituationFileType type,
        long sizeBytes,
        boolean latest,
        Instant uploadedAt,
        @JsonInclude(JsonInclude.Include.NON_NULL) String contentBase64
) {
}
