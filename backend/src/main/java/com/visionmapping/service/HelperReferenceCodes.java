package com.visionmapping.service;

import com.visionmapping.entity.enums.HelperKind;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.lang.Nullable;

/** V38.2: builds the reference code the helper form suggests, such as U01. */
final class HelperReferenceCodes {

    private HelperReferenceCodes() {
    }

    /** The provider's first letter (the details before the first "|"), else the kind's first letter. */
    static String letter(@Nullable String details, HelperKind kind) {
        Objects.requireNonNull(kind, "kind");
        if (details != null) {
            int bar = details.indexOf('|');
            String provider = bar < 0 ? details : details.substring(0, bar);
            for (char ch : provider.toCharArray()) {
                char upper = Character.toUpperCase(ch);
                if (upper >= 'A' && upper <= 'Z') {
                    return String.valueOf(upper);
                }
            }
        }
        return kind.name().substring(0, 1);
    }

    /** The letter and one more than the highest number already used after it, at least two digits. */
    static String next(String letter, List<String> existingCodes) {
        int max = 0;
        for (String code : existingCodes) {
            max = Math.max(max, number(letter, code));
        }
        return "%s%02d".formatted(letter, max + 1);
    }

    private static int number(String letter, @Nullable String code) {
        if (code == null) {
            return 0;
        }
        String trimmed = code.trim().toUpperCase(Locale.ROOT);
        if (trimmed.length() < 2 || !trimmed.startsWith(letter)) {
            return 0;
        }
        String digits = trimmed.substring(letter.length());
        if (digits.length() > 6 || !digits.chars().allMatch(Character::isDigit)) {
            return 0;
        }
        return Integer.parseInt(digits);
    }
}
