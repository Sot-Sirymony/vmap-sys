package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;

/** V38 (D-38-3): one helper as the obstacle shows it. {@code archived} marks an archived helper (BR-38-4). */
public record ObstacleHelperLinkResponse(
        Long helperId,
        String code,
        String name,
        HelperKind kind,
        ObstacleType category,
        Long partnerId,
        HelpStatus helpStatus,
        String note,
        boolean archived
) {
}
