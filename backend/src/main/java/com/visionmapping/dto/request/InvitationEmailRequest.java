package com.visionmapping.dto.request;

import com.visionmapping.service.mail.EmailLanguage;
import jakarta.validation.constraints.Pattern;
import org.jspecify.annotations.Nullable;

/** V114 (FR-114-16): the language of an invitation that is sent again; both when left out. */
public record InvitationEmailRequest(
        @Nullable @Pattern(regexp = EmailLanguage.PATTERN, message = EmailLanguage.MESSAGE) String emailLanguage
) {
}
