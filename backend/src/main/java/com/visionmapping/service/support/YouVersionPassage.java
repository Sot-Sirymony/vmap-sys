package com.visionmapping.service.support;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * V140 (FR-140-08): splits the HTML of one chapter from YouVersion into verses. A verse starts at an empty
 * {@code <span class="yv-v" v="3">} and runs to the next one, across paragraphs and poetry lines. The verse number
 * label, footnotes and headings are not part of the text. Joined verses carry a range such as {@code v="2-3"}.
 */
public final class YouVersionPassage {

    /** The verses {@code from} to {@code to} and their words; {@code to} is {@code from} unless verses are joined. */
    public record Verse(int from, int to, String text) {
    }

    private static final Pattern CLASS = Pattern.compile("class=\"([^\"]*+)\"");
    private static final Pattern NUMBER = Pattern.compile("\\sv=\"(\\d{1,3})(?:[-,](\\d{1,3}))?");
    /** Verse labels, footnotes and cross references, and headings. */
    private static final Pattern LEFT_OUT = Pattern.compile("yv-vlbl|va|yv-n|yv-h|ms\\d?|mr|s\\d?|sr|r|sp|qa");
    private static final Pattern ENTITY = Pattern.compile("&(#x[0-9a-fA-F]{1,6}|#\\d{1,7}|amp|lt|gt|quot|apos|nbsp);");

    private final List<Verse> verses = new ArrayList<>();
    private final StringBuilder words = new StringBuilder();
    private int from;
    private int to;
    /** How deep inside an element that is left out; 0 is outside. */
    private int leftOut;

    private YouVersionPassage() {
    }

    public static List<Verse> verses(String html) {
        YouVersionPassage passage = new YouVersionPassage();
        int at = 0;
        while (at < html.length()) {
            int open = html.indexOf('<', at);
            int close = open < 0 ? -1 : html.indexOf('>', open);
            if (close < 0) {
                passage.text(html.substring(at));
                break;
            }
            passage.text(html.substring(at, open));
            passage.tag(html.substring(open + 1, close));
            at = close + 1;
        }
        passage.finish();
        return List.copyOf(passage.verses);
    }

    private void text(String text) {
        if (leftOut == 0 && from > 0) {
            words.append(text);
        }
    }

    private void tag(String tag) {
        boolean closing = tag.startsWith("/");
        boolean empty = tag.endsWith("/") || tag.startsWith("br");
        // A new paragraph or poetry line must not glue two words together.
        if (leftOut == 0 && from > 0 && (tag.startsWith("div") || tag.startsWith("/div") || tag.startsWith("br"))) {
            words.append(' ');
        }
        if (closing) {
            if (leftOut > 0) {
                leftOut--;
            }
            return;
        }
        if (leftOut > 0) {
            if (!empty) {
                leftOut++;
            }
            return;
        }
        Matcher name = CLASS.matcher(tag);
        if (!name.find()) {
            return;
        }
        for (String one : name.group(1).split(" ")) {
            if ("yv-v".equals(one)) {
                start(tag);
                return;
            }
            if (LEFT_OUT.matcher(one).matches() && !empty) {
                leftOut = 1;
                return;
            }
        }
    }

    private void start(String tag) {
        Matcher number = NUMBER.matcher(tag);
        if (!number.find()) {
            return;
        }
        finish();
        from = Integer.parseInt(number.group(1));
        to = number.group(2) == null ? from : Math.max(from, Integer.parseInt(number.group(2)));
    }

    private void finish() {
        String text = decode(words.toString()).replaceAll("\\s+", " ").strip();
        if (from > 0 && !text.isEmpty()) {
            verses.add(new Verse(from, to, text));
        }
        words.setLength(0);
    }

    private static String decode(String text) {
        return ENTITY.matcher(text).replaceAll(match -> Matcher.quoteReplacement(switch (match.group(1)) {
            case "amp" -> "&";
            case "lt" -> "<";
            case "gt" -> ">";
            case "quot" -> "\"";
            case "apos" -> "'";
            case "nbsp" -> " ";
            default -> character(match.group(1));
        }));
    }

    private static String character(String reference) {
        boolean hex = reference.charAt(1) == 'x';
        int code = Integer.parseInt(reference.substring(hex ? 2 : 1), hex ? 16 : 10);
        return Character.isValidCodePoint(code) ? Character.toString(code) : "";
    }
}
