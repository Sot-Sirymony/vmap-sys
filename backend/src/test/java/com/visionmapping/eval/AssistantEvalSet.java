package com.visionmapping.eval;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;
import tools.jackson.databind.ObjectMapper;

/** V84 (FR-84-01, FR-84-02): the assistant's test set in src/test/resources/assistant-eval/cases.json. */
record AssistantEvalSet(String about, Map<String, Item> plan, List<Case> cases) {

    /** {key} for a plan item's code, {today+N} for a date N days from the run. */
    static final Pattern PLACEHOLDER = Pattern.compile("\\{([a-z0-9]+)(?:\\+(\\d+))?}");

    /** One item of the seeded plan. owner "other" puts it in another person's plan. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    record Item(String kind, @Nullable String parent, String title, @Nullable Integer target, @Nullable Integer due,
                @Nullable String status, @Nullable String blocker, @Nullable String description, @Nullable String owner) {
    }

    /** The card a reply must show: one of the tools (a|b), with these input values. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    record Change(String tool, Map<String, String> input) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Case(String id, String group, String language, List<String> permissions, String message, List<String> mustUse,
                List<String> mustNotUse, @Nullable Change change, List<String> replyMust, List<String> replyMustNot) {
    }

    static AssistantEvalSet load() throws IOException {
        try (InputStream in = AssistantEvalSet.class.getResourceAsStream("/assistant-eval/cases.json")) {
            return new ObjectMapper().readValue(in, AssistantEvalSet.class);
        }
    }

    /** Every placeholder in a text: the plan key, or "today" for a date. */
    static List<String> placeholders(String text) {
        Matcher matcher = PLACEHOLDER.matcher(text);
        java.util.List<String> keys = new java.util.ArrayList<>();
        while (matcher.find()) {
            keys.add(matcher.group(1));
        }
        return keys;
    }

    /** The text with each placeholder filled in from codes (key to code) and today. */
    static String fill(String text, Map<String, String> codes, java.time.LocalDate today) {
        Matcher matcher = PLACEHOLDER.matcher(text);
        StringBuilder out = new StringBuilder();
        while (matcher.find()) {
            String value = "today".equals(matcher.group(1))
                    ? today.plusDays(matcher.group(2) == null ? 0 : Long.parseLong(matcher.group(2))).toString()
                    : codes.getOrDefault(matcher.group(1), matcher.group());
            matcher.appendReplacement(out, Matcher.quoteReplacement(value));
        }
        matcher.appendTail(out);
        return out.toString();
    }
}
