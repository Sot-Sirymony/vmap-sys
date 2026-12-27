package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.SnoozeRecordType;
import java.time.LocalDate;

/**
 * V48 (FR-48-13), V106 (FR-106-12): one request, or one Waiting partner. {@code type} says what it is: a
 * message past its follow-up date (MESSAGE, record = the message), a helper
 * asked 7 or more days ago (HELPER_LINK, record = the obstacle's link to the
 * helper) or a Waiting partner with no next action (PARTNER, record = the
 * partner). {@code since} is the follow-up date, the day asked or the last
 * contact.
 */
public record FollowUpDueRow(
        SnoozeRecordType type,
        Long recordId,
        String who,
        String about,
        LocalDate since,
        Long partnerId,
        String partnerEmail,
        Long messageId,
        Long obstacleId,
        Long helperId,
        String obstacleTitle,
        LocalDate askedOn,
        LocalDate dueOn
) {
}
