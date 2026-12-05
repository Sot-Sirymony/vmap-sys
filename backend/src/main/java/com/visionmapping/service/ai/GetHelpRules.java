package com.visionmapping.service.ai;

import com.visionmapping.dto.response.GetHelpResponses.RuleResult;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.lang.Nullable;

/**
 * V40 (BRD 40 section 4): the Get help assistant's accuracy rules, as code.
 * They run on every assistant answer before it is shown, and on the
 * participant's own request when it is checked. Must rules remove or block;
 * Should rules warn. Messages are plain English keys the browser translates.
 */
public final class GetHelpRules {

    public static final String MUST = "MUST";
    public static final String SHOULD = "SHOULD";

    /** Every rule, in the order the admin page lists them. */
    public static final List<String> RULES = List.of("GA-R-01", "GA-R-02", "GA-R-03", "GA-R-04", "GA-R-05", "GA-R-06", "GA-R-07",
            "GA-R-08", "GA-R-09", "GA-R-10");

    static final int MIN_WORDS = 60;
    static final int MAX_WORDS = 180;
    // Khmer has no spaces between words, so its length is counted in letters.
    static final int MIN_KHMER_LETTERS = 150;
    static final int MAX_KHMER_LETTERS = 1100;

    private static final Pattern NUMBER = Pattern.compile("\\d+");
    private static final Pattern URL = Pattern.compile("https?://[^\\s)>\\]]+", Pattern.CASE_INSENSITIVE);
    private static final Pattern EMAIL = Pattern.compile("[\\w.+-]+@[\\w-]+\\.[\\w.-]+");
    private static final Pattern PHONE = Pattern.compile("\\+?\\d[\\d\\s().-]{7,}\\d");
    private static final Pattern CAPITALISED = Pattern.compile("\\b\\p{Lu}[\\p{L}'’-]*");
    private static final Pattern KHMER = Pattern.compile("[\\u1780-\\u17FF]");
    private static final Pattern ASK_SPLIT = Pattern.compile(";|\\?(?=\\s*\\S)|\\band also\\b|\\bas well as\\b|\\band\\b|\\balso\\b",
            Pattern.CASE_INSENSITIVE);

    /** Capitalised words that are not names: greetings, sign-offs, months, days and "I". */
    private static final Set<String> NOT_NAMES = Set.of("i", "i'm", "i’m", "i've", "i’ve", "i'd", "i’d", "i'll", "i’ll", "dear", "hi",
            "hello", "best", "kind", "warm", "warmest", "regards", "thank", "thanks", "sincerely", "yours", "cheers", "ok", "okay",
            "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
            "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec", "monday", "tuesday", "wednesday",
            "thursday", "friday", "saturday", "sunday", "re", "subject", "p.s", "ps");

    /** GA-R-08: words that sound demanding, in English and Khmer (Khmer list to be confirmed by the Khmer reviewer). */
    static final List<String> DEMANDING = List.of("must", "urgent", "urgently", "immediately", "asap", "as soon as possible",
            "right away", "demand", "you need to", "you have to", "ត្រូវតែ", "បន្ទាន់", "ភ្លាមៗ");

    /** GA-R-09: titles that are not part of the name a message greets by. */
    private static final Set<String> TITLES = Set.of("dr", "mr", "mrs", "ms", "miss", "prof", "professor", "sir", "madam", "dr.",
            "lok", "neak", "លោក", "លោកស្រី", "អ្នកស្រី", "អ្នក", "បណ្ឌិត", "សាស្ត្រាចារ្យ");

    /** GA-R-06: words that give a request a size (time, amount or deadline). */
    private static final List<String> SIZE_WORDS = List.of("minute", "hour", "call", "meeting", "meet", "chat", "coffee", "review",
            "read", "look", "reply", "answer", "introduc", "intro", "email", "by ", "before", "week", "day", "once", "one ", "quick",
            "short", "brief", "page", "draft", "នាទី", "ម៉ោង", "ថ្ងៃ", "សប្តាហ៍", "ពិនិត្យ", "ជួប", "មួយ");

    private GetHelpRules() {
    }

    /**
     * GA-R-05: the facts an answer may use. The text is everything sent to
     * Claude plus what the participant typed; numbers are kept as written and
     * without leading zeros, so "08" in a date allows "8".
     */
    public record Facts(String lowerText, Set<String> numbers) {

        public Facts {
            numbers = com.visionmapping.util.Copies.set(numbers);
        }

        public static Facts of(String text) {
            String normal = asciiDigits(text == null ? "" : text);
            Set<String> numbers = new LinkedHashSet<>();
            Matcher matcher = NUMBER.matcher(normal);
            while (matcher.find()) {
                numbers.add(matcher.group());
                numbers.add(stripZeros(matcher.group()));
            }
            return new Facts(normal.toLowerCase(Locale.ROOT), numbers);
        }

        boolean hasWord(String word) {
            return Pattern.compile("(?<![\\p{L}])" + Pattern.quote(word.toLowerCase(Locale.ROOT)) + "(?![\\p{L}])").matcher(lowerText).find();
        }
    }

    /**
     * GA-R-05: names, numbers and links in the text that are not in the facts.
     * A capitalised word at the start of a sentence or line is not taken for a name.
     */
    public static List<String> unknownFacts(@Nullable String text, Facts facts) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        String normal = asciiDigits(text);
        Set<String> unknown = new LinkedHashSet<>();
        Matcher urls = URL.matcher(normal);
        while (urls.find()) {
            String url = urls.group().replaceAll("[.,;:!?]+$", "");
            if (!facts.lowerText().contains(url.toLowerCase(Locale.ROOT))) {
                unknown.add(url);
            }
        }
        String withoutUrls = URL.matcher(normal).replaceAll(" ");
        Matcher numbers = NUMBER.matcher(withoutUrls);
        while (numbers.find()) {
            String number = numbers.group();
            if (!facts.numbers().contains(number) && !facts.numbers().contains(stripZeros(number))) {
                unknown.add(number);
            }
        }
        Matcher words = CAPITALISED.matcher(withoutUrls);
        while (words.find()) {
            String word = words.group().replaceAll("['’-]+$", "");
            if (word.length() < 2 || NOT_NAMES.contains(word.toLowerCase(Locale.ROOT)) || startsSentence(withoutUrls, words.start())) {
                continue;
            }
            if (!facts.hasWord(word)) {
                unknown.add(word);
            }
        }
        return List.copyOf(unknown);
    }

    /** GA-R-05 as a rule result. */
    public static RuleResult facts(List<String> unknown, String field) {
        return unknown.isEmpty()
                ? pass("GA-R-05", MUST, field)
                : fail("GA-R-05", MUST, "Not in your records: {items}. Check or remove them before you use this.",
                        Map.of("items", String.join(", ", unknown)), field);
    }

    /**
     * GA-R-06: exactly one specific request. None is a Must failure; two or
     * more asks, or an ask with no size, are Should warnings.
     */
    public static List<RuleResult> request(@Nullable String request) {
        String text = request == null ? "" : request.trim();
        if (text.isEmpty()) {
            return List.of(fail("GA-R-06", MUST, "Say what you are asking for.", Map.of(), "request"));
        }
        List<RuleResult> results = new ArrayList<>();
        long asks = ASK_SPLIT.splitAsStream(text).map(String::trim).filter(part -> part.split("\\s+").length >= 3).count();
        if (KHMER.matcher(text).find()) {
            // Khmer joins asks without "and"; count the Khmer "and" words instead.
            asks = 1 + countOf(text, "និង") + countOf(text, "ហើយ");
        }
        results.add(asks > 1
                ? fail("GA-R-06", SHOULD, "This asks for more than one thing. One clear request gets a yes more often.", Map.of(), "request")
                : pass("GA-R-06", SHOULD, "request"));
        String lower = asciiDigits(text).toLowerCase(Locale.ROOT) + " ";
        boolean sized = NUMBER.matcher(lower).find() || SIZE_WORDS.stream().anyMatch(lower::contains);
        results.add(sized ? pass("GA-R-06", SHOULD, "request")
                : fail("GA-R-06", SHOULD, "Say how much help you need, e.g. 30 minutes or one review.", Map.of(), "request"));
        return results;
    }

    /** GA-R-07: the message names a benefit to the partner and an expected outcome. */
    public static RuleResult benefitAndOutcome(@Nullable String benefit, @Nullable String outcome) {
        boolean ok = benefit != null && !benefit.isBlank() && outcome != null && !outcome.isBlank();
        return ok ? pass("GA-R-07", SHOULD, "body")
                : fail("GA-R-07", SHOULD, "Say what the partner gains and what their help will make possible.", Map.of(), "body");
    }

    /** GA-R-08: no demanding words, and a length that is easy to read. */
    public static List<RuleResult> tone(@Nullable String body, String field) {
        String text = body == null ? "" : body;
        String lower = text.toLowerCase(Locale.ROOT);
        List<String> found = DEMANDING.stream().filter(word -> containsWord(lower, word)).toList();
        List<RuleResult> results = new ArrayList<>();
        results.add(found.isEmpty() ? pass("GA-R-08", SHOULD, field)
                : fail("GA-R-08", SHOULD, "These words can sound demanding: {words}. A softer word keeps it respectful.",
                        Map.of("words", String.join(", ", found)), field));
        if ("body".equals(field)) {
            boolean khmer = KHMER.matcher(text).find();
            int size = khmer ? text.replaceAll("\\s", "").length() : text.trim().isEmpty() ? 0 : text.trim().split("\\s+").length;
            int min = khmer ? MIN_KHMER_LETTERS : MIN_WORDS;
            int max = khmer ? MAX_KHMER_LETTERS : MAX_WORDS;
            if (size < min) {
                results.add(fail("GA-R-08", SHOULD, "The message is very short. Add why it matters and what you are asking for.", Map.of(), field));
            } else if (size > max) {
                results.add(fail("GA-R-08", SHOULD, "The message is long. A shorter message is easier to say yes to.", Map.of(), field));
            } else {
                results.add(pass("GA-R-08", SHOULD, field));
            }
        }
        return results;
    }

    /** GA-R-09: greets the partner by the name on record, and holds no email address or phone number. */
    public static List<RuleResult> greetingAndContact(@Nullable String body, @Nullable String partnerName) {
        String text = body == null ? "" : body;
        List<RuleResult> results = new ArrayList<>();
        // Any part of the name except a title counts ("Dear Lina" and "Dear Dr Sok" both greet "Dr Lina Sok").
        List<String> parts = partnerName == null ? List.of() : java.util.Arrays.stream(partnerName.trim().split("\\s+"))
                .map(part -> part.replaceAll("[.,]+$", ""))
                .filter(part -> !part.isEmpty() && !TITLES.contains(part.toLowerCase(Locale.ROOT)))
                .toList();
        String lowerText = text.toLowerCase(Locale.ROOT);
        boolean greets = parts.isEmpty() || parts.stream().anyMatch(part -> lowerText.contains(part.toLowerCase(Locale.ROOT)));
        results.add(greets ? pass("GA-R-09", MUST, "body")
                : fail("GA-R-09", MUST, "Greet {name} by name.", Map.of("name", partnerName == null ? "" : partnerName.trim()), "body"));
        boolean contact = EMAIL.matcher(text).find() || PHONE.matcher(asciiDigits(text)).find();
        results.add(contact ? fail("GA-R-09", MUST, "Remove the email address or phone number from the message.", Map.of(), "body")
                : pass("GA-R-09", MUST, "body"));
        return results;
    }

    /** GA-R-03: today or later, and not after the dream's target date. */
    public static RuleResult dateInRange(@Nullable LocalDate date, LocalDate today, @Nullable LocalDate dreamTarget, String field) {
        if (date == null) {
            return fail("GA-R-03", MUST, "Choose a date.", Map.of(), field);
        }
        if (date.isBefore(today)) {
            return fail("GA-R-03", MUST, "Choose a date from today on.", Map.of(), field);
        }
        if (dreamTarget != null && date.isAfter(dreamTarget)) {
            return fail("GA-R-03", MUST, "Choose a date on or before the dream's target date ({date}).", Map.of("date", dreamTarget.toString()),
                    field);
        }
        return pass("GA-R-03", MUST, field);
    }

    /** GA-R-04: no later than the date it is protecting (the blocked task's due date, or the step's target date). */
    public static RuleResult notAfter(@Nullable LocalDate date, @Nullable LocalDate latest, String field) {
        if (date == null || latest == null || !date.isAfter(latest)) {
            return pass("GA-R-04", SHOULD, field);
        }
        return fail("GA-R-04", SHOULD, "This is after {date}, the date it is meant to protect. An earlier date leaves time to act.",
                Map.of("date", latest.toString()), field);
    }

    public static RuleResult pass(String rule, String level, @Nullable String field) {
        return new RuleResult(rule, level, true, "", Map.of(), field);
    }

    public static RuleResult fail(String rule, String level, String message, Map<String, String> params, @Nullable String field) {
        return new RuleResult(rule, level, false, message, params, field);
    }

    /** True when any Must rule failed. */
    public static boolean mustFails(List<RuleResult> results) {
        return results.stream().anyMatch(result -> !result.passed() && MUST.equals(result.level()));
    }

    /** Khmer digits (០ to ៩) as ASCII, so numbers compare across languages. */
    static String asciiDigits(String text) {
        StringBuilder out = new StringBuilder(text.length());
        for (char letter : text.toCharArray()) {
            out.append(letter >= '០' && letter <= '៩' ? (char) ('0' + (letter - '០')) : letter);
        }
        return out.toString();
    }

    private static String stripZeros(String number) {
        String stripped = number.replaceFirst("^0+(?=\\d)", "");
        return stripped.isEmpty() ? "0" : stripped;
    }

    private static boolean startsSentence(String text, int index) {
        int at = index - 1;
        while (at >= 0 && (text.charAt(at) == ' ' || text.charAt(at) == '\t' || text.charAt(at) == '"' || text.charAt(at) == '“'
                || text.charAt(at) == '(')) {
            at--;
        }
        return at < 0 || ".!?:\n\r".indexOf(text.charAt(at)) >= 0;
    }

    private static boolean containsWord(String lower, String word) {
        if (KHMER.matcher(word).find()) {
            return lower.contains(word);
        }
        return Pattern.compile("(?<![\\p{L}])" + Pattern.quote(word) + "(?![\\p{L}])").matcher(lower).find();
    }

    private static int countOf(String text, String word) {
        int count = 0;
        int from = text.indexOf(word);
        while (from >= 0) {
            count++;
            from = text.indexOf(word, from + word.length());
        }
        return count;
    }
}
