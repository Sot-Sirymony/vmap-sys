package com.visionmapping.service.support;

import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.util.Copies;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/**
 * V133 (FR-133-01 to 07): which of the user's helpers fit one obstacle. The one
 * rule behind "n helpers fit", Get help's second step and the AI ranking. It
 * reads only the user's own records, here on the server.
 *
 * <ol>
 * <li>A helper the obstacle names (its reference code, its H- code, its
 * partner's P- code or its full name) fits.</li>
 * <li>For a knowledge or skill gap, a helper about the same words fits.</li>
 * <li>For the other types, a helper of the same category fits. For a knowledge
 * or skill gap the category alone counts only for people and organizations,
 * and only when nothing above matched: a course on another subject is no help.</li>
 * </ol>
 */
public final class HelperFit {

    /** As many as one obstacle can hold, so the number shown is the number listed. */
    public static final int MAX_FITS = 10;

    /** One fitting helper; {@code matchedOn} is the codes or words that made it fit, empty for a category match. */
    public record Fit(Helper helper, boolean named, double score, List<String> matchedOn) {

        public Fit {
            matchedOn = Copies.list(matchedOn);
        }
    }

    private static final Set<ObstacleType> TOPIC_TYPES = Set.of(ObstacleType.KNOWLEDGE, ObstacleType.SKILL);
    private static final Set<HelperKind> GENERAL_KINDS = Set.of(HelperKind.PERSON, HelperKind.ORGANIZATION);
    private static final int MIN_NAME_LENGTH = 8;
    private static final int MAX_REASONS = 3;

    private static final Pattern WORD = Pattern.compile("[\\p{L}\\p{M}\\p{N}#+]+");
    private static final Pattern CODE = Pattern.compile("(?<![\\p{L}\\p{N}-])([A-Za-z]{1,3})(-?)0*(\\d{1,4})(?![\\p{L}\\p{N}])");
    /** Written with a hyphen these are the plan's own items (G-001, S-080), not a helper. */
    private static final Set<String> PLAN_PREFIXES = Set.of("VA", "D", "G", "S", "T", "O");
    private static final Set<String> SHORT_WORDS = Set.of("ai", "ml", "qa", "ui", "ux", "c#", "go");
    /** Words that say nothing about the subject. */
    private static final Set<String> STOP_WORDS = Stream.of(("""
            about after again all also and another any are ask back basic become been before being beside block but build built can
            cannot complete could course day does done each enough experience expert few find first for from full gap get good
            had has have help how into its join knowledge later learn less like limited listed little made make may mentor missing
            month more most much must need never new not now off one only other our out over own part plan practice real same
            section see set should skill some still study take than that the their them then there these they thing this those
            through time too topic try two under use used using very want was way week weak were what when where which while who
            why will with without work would yet you your guide introduction beginner advanced intermediate master masterclass
            bootcamp complete lesson hour certificate specialization professional primary alternative technical training
            tutorial class book video series project
            """).trim().split("\\s+")).map(HelperFit::stem).collect(Collectors.toUnmodifiableSet());

    private HelperFit() {
    }

    /** The obstacle's own words: what is missing, the planned answer, and the step or task it blocks. */
    public static String textOf(Obstacle obstacle) {
        return join(obstacle.getTitle(), obstacle.getDescription(), obstacle.getSolution(),
                obstacle.getRelatedStep() == null ? null : obstacle.getRelatedStep().getTitle(),
                obstacle.getRelatedTask() == null ? null : obstacle.getRelatedTask().getTitle(),
                obstacle.getRelatedTask() == null ? null : obstacle.getRelatedTask().getBlockerReason());
    }

    /** The user's helpers, read once, ready to be matched against any number of obstacles. */
    public static Index index(List<Helper> helpers) {
        return new Index(helpers);
    }

    public static final class Index {

        private final List<Entry> entries;
        private final Map<String, Integer> helpersWithWord = new HashMap<>();

        private Index(List<Helper> helpers) {
            entries = helpers.stream().map(Entry::of).toList();
            for (Entry entry : entries) {
                Set<String> all = new LinkedHashSet<>(entry.nameWords);
                all.addAll(entry.detailWords);
                all.forEach(word -> helpersWithWord.merge(word, 1, Integer::sum));
            }
        }

        /**
         * The fitting helpers, best first: named ones, then by shared words,
         * then the same category, then by open obstacles helped and by name.
         */
        public List<Fit> fits(ObstacleType type, String obstacleText, Set<Long> alreadyLinked, Map<Long, Long> openCounts) {
            String lower = obstacleText.toLowerCase(Locale.ROOT);
            Set<String> codes = codesIn(obstacleText);
            Set<String> words = wordsOf(obstacleText);
            List<Entry> candidates = entries.stream().filter(entry -> !alreadyLinked.contains(entry.helper.getId())).toList();
            List<Fit> fits = new ArrayList<>();
            for (Entry entry : candidates) {
                Fit fit = fit(entry, type, lower, codes, words);
                if (fit != null) {
                    fits.add(fit);
                }
            }
            if (fits.isEmpty() && TOPIC_TYPES.contains(type)) {
                candidates.stream()
                        .filter(entry -> entry.helper.getCategory() == type && GENERAL_KINDS.contains(entry.helper.getKind()))
                        .forEach(entry -> fits.add(new Fit(entry.helper, false, 0, List.of())));
            }
            return fits.stream()
                    .sorted(Comparator.comparing((Fit fit) -> !fit.named())
                            .thenComparing(Comparator.comparingDouble(Fit::score).reversed())
                            .thenComparing((Fit fit) -> fit.helper().getCategory() != type)
                            .thenComparing(Comparator.comparingLong(
                                    (Fit fit) -> openCounts.getOrDefault(fit.helper().getId(), 0L)).reversed())
                            .thenComparing(fit -> fit.helper().getName(), String.CASE_INSENSITIVE_ORDER))
                    .limit(MAX_FITS)
                    .toList();
        }

        private @Nullable Fit fit(Entry entry, ObstacleType type, String lowerText, Set<String> codes, Set<String> words) {
            List<String> namedBy = new ArrayList<>(entry.codes.entrySet().stream()
                    .filter(code -> codes.contains(code.getKey())).map(Map.Entry::getValue).toList());
            boolean named = !namedBy.isEmpty()
                    || (entry.lowerName.length() >= MIN_NAME_LENGTH && lowerText.contains(entry.lowerName));
            boolean sameCategory = entry.helper.getCategory() == type;
            if (!TOPIC_TYPES.contains(type)) {
                return named || sameCategory ? new Fit(entry.helper, named, 0, namedBy) : null;
            }
            List<String> inName = words.stream().filter(entry.nameWords::contains).toList();
            List<String> inDetails = words.stream().filter(word -> !entry.nameWords.contains(word))
                    .filter(entry.detailWords::contains).toList();
            // A helper kept for another kind of gap needs more than one shared word.
            int shared = inName.size() + inDetails.size();
            boolean aboutIt = TOPIC_TYPES.contains(entry.helper.getCategory())
                    ? !inName.isEmpty() || inDetails.size() >= 2
                    : shared >= 2;
            if (!named && !aboutIt) {
                return null;
            }
            double score = inName.stream().mapToDouble(word -> 2 * rarity(word)).sum()
                    + inDetails.stream().mapToDouble(this::rarity).sum();
            Stream.concat(inName.stream(), inDetails.stream())
                    .sorted(Comparator.comparingDouble(this::rarity).reversed())
                    .limit(Math.max(0, MAX_REASONS - namedBy.size()))
                    .forEach(namedBy::add);
            return new Fit(entry.helper, named, score, namedBy);
        }

        /** A word few helpers carry says more than one most of them carry. */
        private double rarity(String word) {
            return Math.log(1 + (double) entries.size() / helpersWithWord.getOrDefault(word, 1));
        }
    }

    private record Entry(Helper helper, String lowerName, Set<String> nameWords, Set<String> detailWords, Map<String, String> codes) {

        Entry {
            nameWords = Copies.set(nameWords);
            detailWords = Copies.set(detailWords);
            codes = Copies.map(codes);
        }

        static Entry of(Helper helper) {
            Map<String, String> codes = new HashMap<>();
            addCode(codes, helper.getReferenceCode());
            addCode(codes, helper.getCode());
            Partner partner = helper.getPartner();
            if (partner != null) {
                addCode(codes, partner.getCode());
            }
            String name = helper.getName() == null ? "" : helper.getName();
            return new Entry(helper, name.toLowerCase(Locale.ROOT).trim(), wordsOf(name), wordsOf(helper.getDetails()), codes);
        }

        private static void addCode(Map<String, String> codes, @Nullable String code) {
            if (code == null) {
                return;
            }
            Matcher matcher = CODE.matcher(code.trim());
            if (matcher.matches()) {
                codes.put(matcher.group(1).toUpperCase(Locale.ROOT) + matcher.group(3), code.trim());
            }
        }
    }

    private static Set<String> codesIn(String text) {
        Set<String> codes = new LinkedHashSet<>();
        Matcher matcher = CODE.matcher(text);
        while (matcher.find()) {
            String prefix = matcher.group(1).toUpperCase(Locale.ROOT);
            if (!(matcher.group(2).equals("-") && PLAN_PREFIXES.contains(prefix))) {
                codes.add(prefix + matcher.group(3));
            }
        }
        return codes;
    }

    private static Set<String> wordsOf(@Nullable String text) {
        Set<String> words = new LinkedHashSet<>();
        if (text == null) {
            return words;
        }
        Matcher matcher = WORD.matcher(text.toLowerCase(Locale.ROOT));
        while (matcher.find()) {
            String word = stem(matcher.group());
            boolean longEnough = word.length() >= 3 || SHORT_WORDS.contains(word);
            // Numbers and codes (30, U1, S080) are not subject words.
            if (longEnough && !STOP_WORDS.contains(word) && !word.matches("[a-z]{0,3}\\d+\\+?")) {
                words.add(word);
            }
        }
        return words;
    }

    /** Enough for "tests", "testing" and "test" to meet; both sides are cut the same way. */
    private static String stem(String word) {
        if (word.length() > 5 && word.endsWith("ing")) {
            return word.substring(0, word.length() - 3);
        }
        if (word.length() > 4 && word.endsWith("ies")) {
            return word.substring(0, word.length() - 3) + "y";
        }
        if (word.length() > 3 && word.endsWith("s") && !word.endsWith("ss")) {
            return word.substring(0, word.length() - 1);
        }
        return word;
    }

    private static String join(@Nullable String... parts) {
        return Stream.of(parts).filter(part -> part != null && !part.isBlank()).collect(Collectors.joining(". "));
    }
}
