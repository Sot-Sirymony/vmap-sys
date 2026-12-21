package com.visionmapping.service.support;

import com.visionmapping.entity.enums.ObstacleType;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;

/**
 * V80 (FR-80-01, FR-80-07, D-80-1): a first guess at an obstacle's type from the words of a one-line blocker, so a
 * quick obstacle needs no type. Plain word rules, checked in order; the user changes it in one click. Not AI, so it
 * always answers, and the same words always give the same type.
 */
public final class ObstacleTypeGuess {

    private static final Map<ObstacleType, List<String>> WORDS = new LinkedHashMap<>();

    static {
        WORDS.put(ObstacleType.MONEY, List.of("money", "cost", "costs", "afford", "budget", "fund", "funding", "pay", "price",
                "loan", "cash", "fee", "fees"));
        WORDS.put(ObstacleType.TIME, List.of("time", "busy", "hours", "schedule", "deadline", "late", "overloaded"));
        WORDS.put(ObstacleType.DECISION, List.of("decide", "decision", "choose", "choice", "undecided", "approval", "approve"));
        WORDS.put(ObstacleType.MOTIVATION, List.of("motivation", "motivated", "tired", "lazy", "procrastinate",
                "procrastinating", "bored", "afraid", "fear", "scared", "discouraged"));
        WORDS.put(ObstacleType.PARTNER, List.of("boss", "manager", "colleague", "partner", "team", "conflict", "argue",
                "argument", "client", "family", "spouse"));
        WORDS.put(ObstacleType.SYSTEM, List.of("system", "software", "tool", "tools", "access", "login", "computer",
                "laptop", "internet", "process", "permission"));
        WORDS.put(ObstacleType.SKILL, List.of("skill", "skills", "practice", "can't", "cannot", "unable", "write", "speak",
                "code", "design", "present"));
        WORDS.put(ObstacleType.KNOWLEDGE, List.of("know", "knowledge", "learn", "understand", "how", "what", "where",
                "which", "information", "unclear", "confused"));
    }

    private static final Pattern NOT_WORD = Pattern.compile("[^a-z']+");

    private ObstacleTypeGuess() {
    }

    /** The first type whose words appear in the text, or Other. */
    public static ObstacleType of(@Nullable String text) {
        if (text == null || text.isBlank()) {
            return ObstacleType.OTHER;
        }
        List<String> words = List.of(NOT_WORD.split(text.toLowerCase(Locale.ROOT).replace('’', '\'')));
        for (Map.Entry<ObstacleType, List<String>> entry : WORDS.entrySet()) {
            if (entry.getValue().stream().anyMatch(words::contains)) {
                return entry.getKey();
            }
        }
        return ObstacleType.OTHER;
    }
}
