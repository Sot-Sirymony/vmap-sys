package com.visionmapping.service.ai.assistant;

import com.visionmapping.dto.response.AssistantResponses.Warning;
import com.visionmapping.dto.response.GetHelpResponses.RuleResult;
import com.visionmapping.service.ai.GetHelpRules;
import java.time.Clock;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V84 (FR-84-22): a change the Assistant proposes on a page that has its own
 * rule check is checked against the same rules before its card is shown. On
 * the Obstacles and Communication pages that is Get help's GA-R rules: a task
 * or step date from today on (GA-R-03), and a message that sounds respectful,
 * has a readable length, asks for one thing and holds no email address or phone
 * number (GA-R-06, GA-R-08, GA-R-09). A broken Must rule blocks Approve.
 */
@Component
@RequiredArgsConstructor
public class AssistantPageRules {

    /** The pages whose own assistant checks requests for help. */
    static final Set<String> HELP_PAGES = Set.of("OBSTACLES", "COMMUNICATION");
    private static final Set<String> DATED = Set.of("add_task", "update_task", "add_step", "update_step");
    private static final Set<String> MESSAGES = Set.of("draft_message", "update_message");
    private static final List<String> DATE_KEYS = List.of("due_date", "target_date", "start_date");

    private final Clock personClock;

    /** What the page's rules say about one proposed change; empty when they pass or the page has none. */
    public List<RuleResult> check(@Nullable String page, String tool, Map<String, Object> input) {
        if (page == null || !HELP_PAGES.contains(page)) {
            return List.of();
        }
        List<RuleResult> results = new ArrayList<>();
        if (DATED.contains(tool)) {
            LocalDate today = LocalDate.now(personClock);
            for (String key : DATE_KEYS) {
                LocalDate date = date(input.get(key));
                if (date != null) {
                    results.add(GetHelpRules.dateInRange(date, today, null, key));
                }
            }
            Object steps = input.get("steps");
            if (steps instanceof List<?> list) {
                for (Object step : list) {
                    if (step instanceof Map<?, ?> map) {
                        LocalDate date = date(map.get("target_date"));
                        if (date != null) {
                            results.add(GetHelpRules.dateInRange(date, today, null, "target_date"));
                        }
                    }
                }
            }
        }
        if (MESSAGES.contains(tool)) {
            String body = text(input.get("message_body"));
            if (body != null) {
                results.addAll(GetHelpRules.tone(body, "body"));
                // The partner's name is checked on the page; here only the contact details.
                results.addAll(GetHelpRules.greetingAndContact(body, null));
            }
            String request = text(input.get("request"));
            if (request != null) {
                results.addAll(GetHelpRules.request(request));
            }
        }
        return results.stream().filter(result -> !result.passed()).toList();
    }

    /** The broken rules as words the app translates. */
    public static List<Warning> problems(List<RuleResult> broken) {
        return broken.stream().map(result -> new Warning(result.message(), result.params())).distinct().toList();
    }

    @Nullable
    private static LocalDate date(@Nullable Object value) {
        String text = text(value);
        if (text == null) {
            return null;
        }
        try {
            return LocalDate.parse(text);
        } catch (DateTimeParseException ignored) {
            // The tool refuses it with its own words.
            return null;
        }
    }

    @Nullable
    private static String text(@Nullable Object value) {
        return value == null || String.valueOf(value).isBlank() ? null : String.valueOf(value).trim();
    }
}
