package com.visionmapping.dto.response;

import java.time.Instant;
import org.jspecify.annotations.Nullable;

/**
 * V21 (TF-FR-36): one person in the admin two-step sign-in report: admins,
 * coaches, and anyone else who has it on.
 */
public record TwoFactorReportRow(
        Long userId,
        String fullName,
        String email,
        String role,
        boolean enabled,
        @Nullable String method,
        @Nullable Instant dueAt,
        boolean overdue,
        /** V91 (FR-91-36): how many fingerprint or face devices are saved; never which. */
        long biometricDevices
) {

    /** The row before V91, with no devices. */
    public TwoFactorReportRow(Long userId, String fullName, String email, String role, boolean enabled,
                              @Nullable String method, @Nullable Instant dueAt, boolean overdue) {
        this(userId, fullName, email, role, enabled, method, dueAt, overdue, 0);
    }
}
