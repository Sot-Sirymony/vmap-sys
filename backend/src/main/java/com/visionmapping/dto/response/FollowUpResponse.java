package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.FollowUpSourceType;
import com.visionmapping.entity.enums.WorkStatus;
import java.time.Instant;
import java.time.LocalDate;

/**
 * V42 (FU-FR-04, D-42-7): one follow-up action: what it acts on (the source,
 * with a label to show), and the task or step that acts on it.
 *
 * @param open the record is live and not Completed (D-42-3)
 */
public record FollowUpResponse(
        Long id,
        FollowUpSourceType sourceType,
        Long sourceId,
        Long parentId,
        String sourceLabel,
        boolean sourceArchived,
        String kind,
        Long recordId,
        String recordCode,
        String title,
        WorkStatus status,
        LocalDate date,
        boolean recordArchived,
        boolean open,
        Instant createdAt,
        // V44: the partner the source belongs to (a partner, or an agreed point's contact), for links; null otherwise.
        Long partnerId
) {
}
