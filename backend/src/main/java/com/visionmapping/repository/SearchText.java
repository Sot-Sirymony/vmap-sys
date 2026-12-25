package com.visionmapping.repository;

import java.util.Locale;

/**
 * V98: the text typed in Search, ready for a LIKE. The signs LIKE reads as
 * wildcards are escaped with {@code !}, so "50%" finds "50%" and not
 * everything that holds a 50.
 */
public record SearchText(String exact, String atStart, String anywhere) {

    public static SearchText of(String typed) {
        String lower = typed.strip().toLowerCase(Locale.ROOT);
        String escaped = lower.replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return new SearchText(lower, escaped + "%", "%" + escaped + "%");
    }

    /** Never the text itself: a record's own toString could reach a log (NFR-98-03). */
    @Override
    public String toString() {
        return "SearchText[" + exact.length() + " characters]";
    }
}
