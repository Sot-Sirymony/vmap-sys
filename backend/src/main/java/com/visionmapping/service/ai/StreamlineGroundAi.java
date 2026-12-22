package com.visionmapping.service.ai;

import com.visionmapping.dto.response.StreamlineResponses;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * V82 (FR-82-28 to FR-82-30): AI help for Boil it down, kept as "stage 0" of
 * the Streamline suggestions (D-32-1: saved with a fingerprint, covered by
 * Draft all). Beliefs come back as cards to add, always as Not sure (only the
 * user can check a fact); parts come back without costs (the user types them).
 *
 * <p>NFR-82-08: no names of people are sent. A name typed in a limit's person
 * field is replaced with "a person" wherever it appears in the text sent.
 */
final class StreamlineGroundAi {

    static final int STAGE = 0;
    static final String BELIEF = "BELIEF";
    static final String PART = "PART";
    static final Set<String> ACTIONS = Set.of(BELIEF, PART);
    static final int MAX_EACH = 8;
    static final String A_PERSON = "a person";

    static final String TASK = "Boil it down, before the five stages. Strip the problem to what is known for sure. Suggest up to "
            + MAX_EACH + " beliefs the person probably holds about this goal or step that are worth checking (action BELIEF, the belief "
            + "in detail as one short sentence in the first person, such as \"The bank needs three meetings\"; itemCode the item it "
            + "is about, or empty), favouring assumptions, inherited habits and limits that may not be real. Never present a belief "
            + "as a checked fact. Also suggest up to " + MAX_EACH + " parts the result is made of (action PART, the part's name in "
            + "detail, a few words, with no cost). Do not repeat beliefs or parts already listed.";

    private StreamlineGroundAi() {
    }

    /** Whether the review's Boil it down is still to do, so AI help may be asked for it. */
    static boolean pending(StreamlineResponses.Review review) {
        return review.ground() != null && review.ground().state() == com.visionmapping.entity.enums.StreamlineStageState.PENDING;
    }

    /** The Boil it down answers so far, with every typed person's name taken out (NFR-82-08). */
    static String records(StreamlineResponses.Review review) {
        StreamlineResponses.Ground ground = review.ground();
        if (ground == null) {
            return "";
        }
        List<String> names = names(ground);
        StringBuilder out = new StringBuilder("Boil it down so far:\n");
        if (ground.realGoal() != null) {
            out.append("Real goal: ").append(AiContextBuilder.clip(withoutNames(ground.realGoal(), names))).append('\n');
        }
        for (StreamlineResponses.Belief belief : ground.beliefs()) {
            out.append("- belief: ").append(AiContextBuilder.clip(withoutNames(belief.text(), names)));
            if (belief.basis() != null) {
                out.append(" | ").append(belief.basis());
            }
            if (belief.limit()) {
                out.append(" | a limit");
            }
            out.append('\n');
        }
        for (StreamlineResponses.Part part : ground.parts()) {
            out.append("- part: ").append(AiContextBuilder.clip(withoutNames(part.name(), names))).append('\n');
        }
        return out.toString();
    }

    /** The names typed in limits' person fields, longest first so a full name goes before a part of it. */
    static List<String> names(StreamlineResponses.Ground ground) {
        List<String> names = new ArrayList<>();
        for (StreamlineResponses.Belief belief : ground.beliefs()) {
            if (belief.ownerName() != null && !belief.ownerName().isBlank()) {
                names.add(belief.ownerName().strip());
            }
        }
        names.sort((first, second) -> Integer.compare(second.length(), first.length()));
        return names;
    }

    static String withoutNames(String text, List<String> names) {
        String out = text;
        for (String name : names) {
            out = Pattern.compile(Pattern.quote(name), Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE).matcher(out).replaceAll(A_PERSON);
        }
        return out;
    }

    /**
     * The checked cards: BELIEF and PART only, at most {@value #MAX_EACH} of each,
     * not already in the list, a belief linked only to an active item of the review.
     */
    static List<StreamlineAiService.Suggestion> check(StreamlineResponses.Review review, StreamlineAiService.SuggestionDrafts drafts) {
        Map<String, StreamlineResponses.Item> byCode = new HashMap<>();
        review.items().stream().filter(item -> !item.archived()).forEach(item -> byCode.put(item.code(), item));
        Set<String> seen = new HashSet<>();
        if (review.ground() != null) {
            review.ground().beliefs().forEach(belief -> seen.add(BELIEF + key(belief.text())));
            review.ground().parts().forEach(part -> seen.add(PART + key(part.name())));
        }
        List<String> names = review.ground() == null ? List.of() : names(review.ground());
        Map<String, Integer> counts = new HashMap<>();
        List<StreamlineAiService.Suggestion> out = new ArrayList<>();
        for (StreamlineAiService.SuggestionDraft draft : Optional.ofNullable(drafts).map(StreamlineAiService.SuggestionDrafts::suggestions)
                .orElse(List.of())) {
            if (draft == null) {
                continue;
            }
            String action = trim(draft.action()).toUpperCase(Locale.ROOT);
            String text = clip(withoutNames(trim(draft.detail()), names), BELIEF.equals(action) ? 300 : 120);
            if (!ACTIONS.contains(action) || text.isEmpty() || counts.getOrDefault(action, 0) >= MAX_EACH || !seen.add(action + key(text))) {
                continue;
            }
            counts.merge(action, 1, Integer::sum);
            StreamlineResponses.Item item = BELIEF.equals(action) ? byCode.get(trim(draft.itemCode())) : null;
            out.add(new StreamlineAiService.Suggestion(item == null ? null : item.id(), item == null ? null : item.code(),
                    item == null ? null : item.title(), action, text, clip(trim(draft.reason()), 300),
                    null, null, null, null, null, null, null, null, null));
        }
        return out;
    }

    /** A saved card is shown again until a belief or part with the same text is in the list. */
    static boolean stillOpen(StreamlineResponses.Review review, StreamlineAiService.Suggestion card) {
        if (review.ground() == null) {
            return false;
        }
        String text = key(card.detail());
        return BELIEF.equals(card.action())
                ? review.ground().beliefs().stream().noneMatch(belief -> key(belief.text()).equals(text))
                : review.ground().parts().stream().noneMatch(part -> key(part.name()).equals(text));
    }

    private static String key(String value) {
        return trim(value).toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    private static String trim(String value) {
        return value == null ? "" : value.trim();
    }

    private static String clip(String value, int max) {
        return value.length() <= max ? value : value.substring(0, max).trim();
    }
}
