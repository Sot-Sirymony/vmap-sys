package com.visionmapping.service.mail;

import java.util.Locale;
import org.jspecify.annotations.Nullable;

/** V114 (FR-114-15, FR-114-16): the language of an account email. BOTH is only for an invitation (D-114-4). */
public enum EmailLanguage {
    EN, KM, BOTH;

    public static final String PATTERN = "^(en|km|both)$";
    public static final String MESSAGE = "Choose English, Khmer or both.";

    /** The language of the account; English while it has none. */
    public static EmailLanguage ofAccount(@Nullable String language) {
        return "km".equals(language) ? KM : EN;
    }

    /** What the admin chose for an invitation; both when nothing was chosen. */
    public static EmailLanguage ofInvitation(@Nullable String choice) {
        return choice == null ? BOTH : valueOf(choice.toUpperCase(Locale.ROOT));
    }
}
