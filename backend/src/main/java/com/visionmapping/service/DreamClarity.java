package com.visionmapping.service;

import com.visionmapping.entity.Dream;
import com.visionmapping.entity.enums.Priority;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.lang.Nullable;

/**
 * V56 (FR-56-03, FR-56-04, BR-56-12): the one rule-based clarity check for a
 * dream, used by Build my plan's first stage and by R-02, so the two never
 * disagree. No AI: four plain rules, each a hint and never a gate (BR-56-04).
 *
 * Khmer is written without spaces between words, so a Khmer text counts one
 * word for every {@link #KHMER_CHARS_PER_WORD} Khmer letters (NFR-56-03,
 * Q-56-5: a proposed threshold for the Khmer reviewer to confirm). The word
 * lists are short and kept here in both languages (Q-56-4).
 */
public final class DreamClarity {

    /** The four parts the clarity line counts (FR-56-06), and priority. */
    public enum Part { TITLE, WHY_IMPORTANT, SUCCESS_DEFINITION, TARGET_DATE, PRIORITY }

    /** One state per part (FR-56-01). */
    public enum State { CLEAR, COULD_BE_CLEARER, MISSING }

    /** The state of one part, and the key of the hint to show when it is not clear. */
    public record PartState(Part part, State state, @Nullable String hint) {
    }

    /**
     * FR-56-05: one plain hint per part, in original wording. The client shows
     * the same text (translated) with an example; R-02 uses it as its fix.
     */
    public static final java.util.Map<Part, String> HINTS = java.util.Map.of(
            Part.TITLE, "Say what you will have, do or be. A general word like \"happy\" or \"better\" is hard to plan.",
            Part.WHY_IMPORTANT, "Say why this matters to you, and to whom. A real reason keeps you going.",
            Part.SUCCESS_DEFINITION, "Say how you will know you have done it. A number or a clear test helps.",
            Part.TARGET_DATE, "Pick a date after today that you can really reach.",
            Part.PRIORITY, "Say how important this dream is to you now.");

    public static final int MIN_TITLE_WORDS = 3;
    public static final int MIN_WHY_WORDS = 8;
    /** Q-56-5: Khmer letters that count as one word (a proposal until the Khmer reviewer sets it). */
    public static final int KHMER_CHARS_PER_WORD = 4;
    /** The parts counted in "{n} of 4 parts clear". */
    public static final int COUNTED_PARTS = 4;

    /** General words that say a feeling, not a result (Q-56-4: about 20 per language, reviewed after phase 1). */
    static final Set<String> VAGUE_WORDS = Set.of(
            "happy", "happier", "happiness", "better", "best", "success", "successful", "rich", "richer", "wealthy", "good",
            "great", "fit", "healthy", "healthier", "free", "freedom", "famous", "improve", "improved", "growth", "grow",
            "more", "life", "dream", "dreams",
            "សប្បាយ", "សុភមង្គល", "ល្អ", "ល្អជាង", "ជោគជ័យ", "មាន", "អ្នកមាន", "សុខភាពល្អ", "សេរីភាព", "ល្បី", "កាន់តែល្អ");
    /** Small words that carry no content of their own, so "be happy" has no specific word left. */
    static final Set<String> FILLER_WORDS = Set.of(
            "a", "an", "the", "be", "become", "get", "to", "and", "or", "of", "in", "my", "me", "i", "want", "more", "very",
            "really", "have", "do", "much", "lot", "lots",
            "ក្លាយជា", "អ្នក", "ចង់", "និង", "ខ្ញុំ", "ឱ្យ", "ឲ្យ", "បាន", "មួយ");
    /** Words that make a success measurable as a test (FR-56-03). */
    static final List<String> TEST_WORDS = List.of(
            "without", "every", "each", "at least", "by ", "pass", "passed", "finish", "finished", "complete", "completed",
            "per ", "times", "score", "certificate", "degree", "published", "signed", "launch", "launched", "km", "kg",
            "ដោយមិន", "រៀងរាល់", "រាល់", "យ៉ាងតិច", "ត្រឹម", "ប្រឡងជាប់", "បញ្ចប់", "ទទួលបាន", "សញ្ញាបត្រ", "ដង", "គីឡូ");

    /** The Khmer general and small words, longest first, so a longer word is taken out before a part of it. */
    private static final List<String> KHMER_KNOWN = java.util.stream.Stream.concat(VAGUE_WORDS.stream(), FILLER_WORDS.stream())
            .filter(word -> word.codePoints().anyMatch(code -> code >= 0x1780 && code <= 0x17FF))
            .sorted(java.util.Comparator.comparingInt(String::length).reversed().thenComparing(java.util.Comparator.naturalOrder()))
            .toList();
    private static final Pattern DIGIT = Pattern.compile("[0-9\\u17E0-\\u17E9]");
    private static final Pattern KHMER = Pattern.compile("[\\u1780-\\u17FF]");
    private static final Pattern SPLIT = Pattern.compile("[\\s\\p{Punct}\\u17D4\\u17D5\\u200B]+");

    private DreamClarity() {
    }

    /** The five parts of a saved dream, in the method's order. */
    public static List<PartState> check(Dream dream, LocalDate today) {
        return check(dream.getTitle(), dream.getWhyImportant(), dream.getSuccessDefinition(), dream.getTargetDate(),
                dream.getPriority(), today);
    }

    public static List<PartState> check(@Nullable String title, @Nullable String why, @Nullable String success,
                                        @Nullable LocalDate targetDate, @Nullable Priority priority, LocalDate today) {
        List<PartState> parts = new ArrayList<>();
        parts.add(title(title));
        parts.add(why(why));
        parts.add(success(success));
        parts.add(date(targetDate, today));
        parts.add(priority == null ? new PartState(Part.PRIORITY, State.MISSING, "PRIORITY_MISSING")
                : new PartState(Part.PRIORITY, State.CLEAR, null));
        return parts;
    }

    /** How many of the four counted parts are clear. */
    public static int clearCount(List<PartState> parts) {
        return (int) parts.stream().filter(part -> part.part() != Part.PRIORITY && part.state() == State.CLEAR).count();
    }

    static PartState title(@Nullable String text) {
        if (blank(text)) {
            return new PartState(Part.TITLE, State.MISSING, "TITLE_MISSING");
        }
        List<String> words = words(text);
        return wordCount(text, words) >= MIN_TITLE_WORDS && words.stream().anyMatch(DreamClarity::specific)
                ? new PartState(Part.TITLE, State.CLEAR, null)
                : new PartState(Part.TITLE, State.COULD_BE_CLEARER, "TITLE_VAGUE");
    }

    static PartState why(@Nullable String text) {
        if (blank(text)) {
            return new PartState(Part.WHY_IMPORTANT, State.MISSING, "WHY_MISSING");
        }
        return wordCount(text, words(text)) >= MIN_WHY_WORDS
                ? new PartState(Part.WHY_IMPORTANT, State.CLEAR, null)
                : new PartState(Part.WHY_IMPORTANT, State.COULD_BE_CLEARER, "WHY_SHORT");
    }

    static PartState success(@Nullable String text) {
        if (blank(text)) {
            return new PartState(Part.SUCCESS_DEFINITION, State.MISSING, "SUCCESS_MISSING");
        }
        String lower = " " + text.toLowerCase(Locale.ROOT) + " ";
        boolean measurable = DIGIT.matcher(text).find() || TEST_WORDS.stream().anyMatch(word -> containsWord(lower, word));
        return measurable
                ? new PartState(Part.SUCCESS_DEFINITION, State.CLEAR, null)
                : new PartState(Part.SUCCESS_DEFINITION, State.COULD_BE_CLEARER, "SUCCESS_NOT_MEASURABLE");
    }

    static PartState date(@Nullable LocalDate date, LocalDate today) {
        if (date == null) {
            return new PartState(Part.TARGET_DATE, State.MISSING, "DATE_MISSING");
        }
        return date.isAfter(today)
                ? new PartState(Part.TARGET_DATE, State.CLEAR, null)
                : new PartState(Part.TARGET_DATE, State.COULD_BE_CLEARER, "DATE_PASSED");
    }

    /**
     * A word that says more than a feeling. A Khmer run of words has no spaces,
     * so the general and small words are taken out of it and what is left must
     * still be about one word long.
     */
    static boolean specific(String word) {
        if (!KHMER.matcher(word).find()) {
            return !VAGUE_WORDS.contains(word) && !FILLER_WORDS.contains(word);
        }
        String rest = word;
        for (String known : KHMER_KNOWN) {
            rest = rest.replace(known, "");
        }
        return rest.codePoints().filter(code -> code >= 0x1780 && code <= 0x17FF).count() >= KHMER_CHARS_PER_WORD;
    }

    /** A test word as a whole word in Latin text; Khmer has no spaces, so there it is a plain match. */
    private static boolean containsWord(String lower, String word) {
        if (KHMER.matcher(word).find()) {
            return lower.contains(word);
        }
        String trimmed = word.trim();
        return Pattern.compile("(?<![\\p{L}])" + Pattern.quote(trimmed) + "(?![\\p{L}])").matcher(lower).find();
    }

    /** Words split on spaces and punctuation, lower case. */
    static List<String> words(String text) {
        List<String> out = new ArrayList<>();
        for (String word : SPLIT.split(text.toLowerCase(Locale.ROOT).trim())) {
            if (!word.isEmpty()) {
                out.add(word);
            }
        }
        return out;
    }

    /** NFR-56-03: Latin words count by spaces; Khmer letters count one word per KHMER_CHARS_PER_WORD. */
    static int wordCount(String text, List<String> words) {
        long khmerLetters = text.codePoints().filter(code -> code >= 0x1780 && code <= 0x17FF).count();
        if (khmerLetters == 0) {
            return words.size();
        }
        long latinWords = words.stream().filter(word -> !KHMER.matcher(word).find()).count();
        return (int) (latinWords + khmerLetters / KHMER_CHARS_PER_WORD);
    }

    private static boolean blank(@Nullable String value) {
        return value == null || value.isBlank();
    }
}
