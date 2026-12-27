package com.visionmapping.dto.request;

import jakarta.validation.constraints.Email;
import com.visionmapping.service.mail.EmailLanguage;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/**
 * V23 (UM-FR-22): Add user. No password: the person chooses one from the
 * invitation (D-23-5). role is a role key; empty means Participant. The server
 * checks the viewer may give that role (D-23-9).
 */
public record AdminUserCreateRequest(
        @NotBlank @Size(max = 150) String fullName,
        @NotBlank @Email @Size(max = 180) String email,
        @Size(max = 40) String role,
        Long cohortId,
        /** V114 (FR-114-16): the language of the invitation email; both when left out. */
        @Nullable @Pattern(regexp = EmailLanguage.PATTERN, message = EmailLanguage.MESSAGE) String emailLanguage
) {

    /** The request before V114, without a choice of language. */
    public AdminUserCreateRequest(String fullName, String email, @Nullable String role, @Nullable Long cohortId) {
        this(fullName, email, role, cohortId, null);
    }
}
