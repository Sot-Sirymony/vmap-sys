package com.visionmapping.service.situation;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** V134 (FR-134-13, FR-134-14): what is taken out of a text before it goes to AI, and whether words stand in it. */
public final class ResumeText {

    /** NFR-134-06: enough for about five pages. */
    public static final int MAX_LENGTH = 12_000;
    /** What a person may paste; longer than what is sent, so they are told that it was shortened. */
    public static final int MAX_PASTED = 60_000;
    static final String REMOVED = "[…]";

    private static final Pattern EMAIL = Pattern.compile("[\\w.+'-]{1,64}@[\\w-]{1,63}(?:\\.[\\w-]{1,63}){1,4}"
            // Written with spaces; the end is then a short word in small letters, so the next sentence stays.
            + "|[\\w.+'-]{1,64} ?@ ?[\\w-]{1,63}(?: ?\\. ?[a-z]{2,10}){1,3}");
    private static final Pattern WEB = Pattern.compile("(?i)(?:https?://|www\\.)\\S+"
            + "|(?<![\\w@])(?:[a-z0-9-]{1,63}\\.){1,3}(?:com|org|net|io|me|info|edu|gov|dev|kh)(?:/\\S*)?(?![\\w])");
    /** From + or 0 or (, in either script; the count of digits is checked after. */
    private static final Pattern PHONE = Pattern.compile("(?<![\\d០-៩.])(?:\\+|\\(|[0០]|855|៨៥៥)[\\d០-៩ ().\\-]{6,24}[\\d០-៩]");
    private static final Pattern YEAR = Pattern.compile("(?<!\\d)(?:19|20)\\d{2}(?!\\d)");

    private ResumeText() {
    }

    /** The text that may be sent, and whether it was shortened. */
    public record Cleaned(String text, boolean shortened) {
    }

    public static Cleaned clean(String text) {
        String cleaned = EMAIL.matcher(text).replaceAll(REMOVED);
        cleaned = WEB.matcher(cleaned).replaceAll(REMOVED);
        cleaned = PHONE.matcher(cleaned).replaceAll(found -> Matcher.quoteReplacement(isPhone(found.group()) ? REMOVED : found.group()));
        cleaned = cleaned.strip();
        return cleaned.length() <= MAX_LENGTH ? new Cleaned(cleaned, false) : new Cleaned(cleaned.substring(0, MAX_LENGTH), true);
    }

    private static boolean isPhone(String found) {
        long digits = found.chars().filter(Character::isDigit).count();
        // "01.2019 - 03.2021" is when somebody worked, not how to call them.
        return digits >= 8 && digits <= 15 && !YEAR.matcher(found).find();
    }

    /** FR-134-14: spaces, letter case and hidden marks do not matter; the words do. */
    public static boolean contains(String text, String words) {
        String wanted = squeezed(words);
        return !wanted.isEmpty() && squeezed(text).contains(wanted);
    }

    static String squeezed(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFC).toLowerCase(Locale.ROOT)
                .replaceAll("[\\s\\p{Punct}\\p{Cf}‘’“”–—•·…]+", "");
    }
}
