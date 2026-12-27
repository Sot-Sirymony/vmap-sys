package com.visionmapping.service.notice;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V20 (SV-FR-28 to SV-FR-31): a protected change that was made, to tell the
 * person about once it is saved. recipients are the account email and, for a
 * reminder address change, the old reminder address. detail is the new address,
 * masked, for REMINDER_EMAIL_CHANGED, else null. language (V114, FR-114-15) is the account's, kept here because a
 * deleted account can no longer be asked.
 */
public record AccountNotice(Kind kind, List<String> recipients, String fullName, Instant at, String timeZone, String browser,
                            String detail, @Nullable String language) {

    /** In English: the language of the account is not known. */
    public AccountNotice(Kind kind, List<String> recipients, String fullName, Instant at, String timeZone, String browser, String detail) {
        this(kind, recipients, fullName, at, timeZone, browser, detail, null);
    }

    public enum Kind {
        PASSWORD_CHANGED, DATA_EXPORTED, REMINDER_EMAIL_CHANGED, ACCOUNT_DELETED, RECOVERY_CODE_USED, TWO_FACTOR_CHANGED,
        // V23 (D-23-8): changes a program admin made; detail is the new role's name for ROLE_CHANGED.
        ROLE_CHANGED, ACCOUNT_BLOCKED, ACCOUNT_UNBLOCKED,
        // V23 (UM-FR-13): what the person's role allows was changed; detail is the role's name.
        ROLE_UPDATED,
        // V23 (UM-FR-37): a program admin permanently deleted the account.
        ACCOUNT_DELETED_BY_ADMIN,
        // V91 (FR-91-22, FR-91-31, FR-91-37): a fingerprint or face device added or removed; detail is its name.
        BIOMETRIC_DEVICE_ADDED, BIOMETRIC_DEVICE_REMOVED, BIOMETRIC_KEY_SUSPECT,
        // V91 (FR-91-37): a program admin removed all of them; detail is how many.
        BIOMETRIC_DEVICES_REMOVED_BY_ADMIN,
        // V92 (FR-92-36): a session ended after the behaviour check asked and "Verify it's you" was not passed.
        BEHAVIOUR_SESSION_ENDED;

        /** Made by a program admin, not the person: the notice names no browser and no reason (Q-04). */
        public boolean byAdmin() {
            return this == ROLE_CHANGED || this == ACCOUNT_BLOCKED || this == ACCOUNT_UNBLOCKED || this == ROLE_UPDATED
                    || this == ACCOUNT_DELETED_BY_ADMIN || this == BIOMETRIC_DEVICES_REMOVED_BY_ADMIN;
        }
    }

    public AccountNotice {
        recipients = Copies.list(recipients);
    }
}
