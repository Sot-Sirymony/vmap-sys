package com.visionmapping.service.behaviour;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * V92 (FR-92-20 to FR-92-25): the summary numbers of a block and the averages
 * and spreads of a profile, and how they are written before they are sealed.
 * Timing and speed only: there is no field for a letter, a key name, the order
 * of keys or a position, so none can be stored.
 */
public final class BehaviourNumbers {

    /** FR-92-20: typing, compared. Milliseconds, or a share of key presses for the two rates. */
    public static final List<String> TYPING = List.of("holdMean", "holdSd", "holdMedian", "flightMean", "flightSd",
            "flightP10", "flightMedian", "flightP90", "pauseRate", "backspaceRate");

    /** FR-92-21: mouse movement, compared; it only supports typing (FR-92-29). */
    public static final List<String> MOUSE = List.of("speedMean", "speedSd", "straightness", "clickHoldMean", "prePauseMean");

    private BehaviourNumbers() {
    }

    /** A running average and spread (Welford's method), so the profile keeps no single block. */
    public record Running(long count, double mean, double m2) {

        public static final Running EMPTY = new Running(0, 0, 0);

        public Running add(double value) {
            long next = count + 1;
            double delta = value - mean;
            double nextMean = mean + delta / next;
            return new Running(next, nextMean, m2 + delta * (value - nextMean));
        }

        /** The sample standard deviation; 0 before two values. */
        public double spread() {
            return count < 2 ? 0 : Math.sqrt(Math.max(0, m2) / (count - 1));
        }
    }

    /** Adds a block's compared numbers to a profile's averages. */
    public static Map<String, Running> learn(Map<String, Running> profile, Map<String, Double> block) {
        Map<String, Running> next = new LinkedHashMap<>(profile);
        for (String name : compared()) {
            Double value = block.get(name);
            if (value != null && Double.isFinite(value)) {
                next.put(name, next.getOrDefault(name, Running.EMPTY).add(value));
            }
        }
        return next;
    }

    /** Typing then mouse: every number a profile keeps. */
    public static List<String> compared() {
        return java.util.stream.Stream.concat(TYPING.stream(), MOUSE.stream()).toList();
    }

    /** "name:count:mean:m2;..." */
    public static String writeProfile(Map<String, Running> profile) {
        StringBuilder text = new StringBuilder();
        profile.forEach((name, running) -> text.append(name).append(':').append(running.count()).append(':')
                .append(running.mean()).append(':').append(running.m2()).append(';'));
        return text.toString();
    }

    /** Anything unreadable is left out: a damaged profile is "no data", never "unusual" (FR-92-31). */
    public static Map<String, Running> readProfile(@Nullable String text) {
        Map<String, Running> profile = new LinkedHashMap<>();
        if (text == null) {
            return profile;
        }
        for (String part : text.split(";")) {
            String[] fields = part.split(":");
            if (fields.length == 4 && compared().contains(fields[0])) {
                try {
                    profile.put(fields[0], new Running(Long.parseLong(fields[1]), Double.parseDouble(fields[2]),
                            Double.parseDouble(fields[3])));
                } catch (NumberFormatException ignored) {
                    // Left out.
                }
            }
        }
        return profile;
    }

    /** "name=value;..." */
    public static String writeBlock(Map<String, Double> block) {
        StringBuilder text = new StringBuilder();
        block.forEach((name, value) -> text.append(name).append('=').append(value).append(';'));
        return text.toString();
    }

    public static Map<String, Double> readBlock(@Nullable String text) {
        Map<String, Double> block = new LinkedHashMap<>();
        if (text == null) {
            return block;
        }
        for (String part : text.split(";")) {
            String[] fields = part.split("=");
            if (fields.length == 2) {
                try {
                    block.put(fields[0], Double.parseDouble(fields[1]));
                } catch (NumberFormatException ignored) {
                    // Left out.
                }
            }
        }
        return block;
    }
}
