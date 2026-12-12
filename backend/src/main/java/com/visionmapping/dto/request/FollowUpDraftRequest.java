package com.visionmapping.dto.request;

import jakarta.validation.constraints.Size;

/** V48 (FR-48-13, AC-48-07): the subject and body of a new follow-up, written in the user's language by the app. */
public record FollowUpDraftRequest(@Size(max = 220) String subject, @Size(max = 6000) String messageBody) {
}
