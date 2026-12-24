package com.visionmapping.util;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** V102 (FR-102-24): a number stands with the right English word, "1 goal" or "3 goals", never "goal(s)". */
public final class Plurals {

    private static final Pattern MARK = Pattern.compile("%[sd%]|\\(s\\)(?: (are|have|need))?");
    private static final Map<String, String> SINGULAR_VERBS = Map.of("are", "is", "have", "has", "need", "needs");

    private Plurals() {
    }

    /** "1 device" or "2 devices". */
    public static String count(long number, String one, String many) {
        return number + " " + (number == 1 ? one : many);
    }

    /** A String.format template where every "(s)", and the verb right after it, follows the last number before it. */
    public static String resolve(String template, Object... args) {
        if (!template.contains("(s)")) {
            return template;
        }
        Matcher mark = MARK.matcher(template);
        StringBuilder text = new StringBuilder();
        boolean one = false;
        int next = 0;
        while (mark.find()) {
            String found = mark.group();
            if (found.startsWith("(s)")) {
                String verb = mark.group(1);
                String ending = one ? "" : "s";
                String shown = verb == null ? "" : " " + (one ? SINGULAR_VERBS.get(verb) : verb);
                mark.appendReplacement(text, Matcher.quoteReplacement(ending + shown));
            } else {
                if (!"%%".equals(found)) {
                    Object value = args[next];
                    one = value instanceof Number number && number.longValue() == 1;
                    next++;
                }
                mark.appendReplacement(text, Matcher.quoteReplacement(found));
            }
        }
        return mark.appendTail(text).toString();
    }
}
