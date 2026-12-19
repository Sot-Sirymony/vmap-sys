package com.visionmapping.service.connector.mcp;

import java.util.List;
import java.util.Map;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Component;

/**
 * V73 phase 3 (FR-73-18 to 20): ready-made conversations the user can start
 * from Claude's prompt menu. Each is only words for Claude: it names the
 * tools to use and says to ask before every change. Nothing runs by itself.
 */
@Component
public class McpPrompts {

    /** One prompt argument. */
    public record Argument(String name, String description, boolean required) {
    }

    /** One prompt: its name, what it is for, its arguments and the words Claude gets. */
    public record Prompt(String name, String title, String description, List<Argument> arguments, String template) {

        public Prompt {
            arguments = com.visionmapping.util.Copies.list(arguments);
        }

        /** The words for Claude, with each {name} filled in. */
        public String text(Map<String, String> values) {
            String text = template;
            for (Argument argument : arguments) {
                String value = values.get(argument.name());
                if (argument.required() && (value == null || value.isBlank())) {
                    throw new McpToolException("This prompt needs " + argument.name() + ": " + argument.description());
                }
                text = text.replace("{" + argument.name() + "}", value == null ? "" : value.strip());
            }
            return text;
        }
    }

    static final String ASK_FIRST = " Ask me before every change, and change nothing I did not agree to.";

    private static final List<Prompt> PROMPTS = List.of(
            new Prompt("plan_my_day", "Plan my day",
                    "Look at today and what fell behind, then choose up to three things to focus on.", List.of(),
                    "Help me plan my day in Vision Mapping. Call get_today, then get_insight with view catch_up. Tell me in a few lines what is late, "
                            + "stuck and due today. Then suggest up to three steps or tasks for today's focus, with one "
                            + "sentence each on why. When I agree, save them with set_today." + ASK_FIRST),
            new Prompt("close_my_day", "Close my day",
                    "Look back on today: what got done, what slipped, and the next actions for tomorrow.", List.of(),
                    "Help me close my day in Vision Mapping. Call get_today to see what I planned. Ask me, one question at a "
                            + "time: what did I get done, what slipped, what is blocked, what did I learn, and what is the "
                            + "next action tomorrow. Then save my answers with close_day. Only if I want to, ask what I put "
                            + "into practice and what I am grateful for: those are private reflections, so save them only if "
                            + "Vision Mapping allows it." + ASK_FIRST),
            new Prompt("weekly_review", "Weekly review",
                    "Look back on the week: goals that moved, overdue and blocked work, follow-ups, next week's top three.",
                    List.of(),
                    "Help me do my weekly review in Vision Mapping. Call get_insight with view dashboard, then with view catch_up, and "
                            + "list_records with kind due_review. Tell me which goals moved forward, which tasks are overdue "
                            + "or blocked, and which partners need a follow-up. Ask me what to change and my top three "
                            + "priorities for next week. Save the review with add_review when I agree." + ASK_FIRST),
            new Prompt("monthly_review", "Monthly review",
                    "Look at each dream: still important, raise it, pause it, or add a new one; and what help is missing.",
                    List.of(),
                    "Help me do my monthly review in Vision Mapping. Call list_dreams and get_insight with view plan_status. "
                            + "For each active dream, ask me: is it still important, should I raise it, pause it or let it go? "
                            + "Ask what new dream I want to add and which partners or resources are missing. Make only the "
                            + "changes I agree to, and save the review with add_review." + ASK_FIRST),
            new Prompt("plan_12_months", "Plan 12 months",
                    "Lay out one dream's goals and steps over the next 12 months, as a timeline to check before saving.",
                    List.of(new Argument("dream", "The dream's code or title.", true)),
                    "Help me plan the next 12 months for my dream {dream} in Vision Mapping. Call get_plan for that dream to see its goals "
                            + "and steps. Suggest start and target dates month by month, keeping what must happen first "
                            + "before what depends on it. Show me the plan with preview_plan_changes and apply it with "
                            + "apply_plan_changes only after I agree." + ASK_FIRST));

    public List<Prompt> all() {
        return PROMPTS;
    }

    @Nullable
    public Prompt find(@Nullable String name) {
        return PROMPTS.stream().filter(prompt -> prompt.name().equals(name)).findFirst().orElse(null);
    }
}
