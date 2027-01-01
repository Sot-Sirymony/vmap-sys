package com.visionmapping.service.connector.mcp;

import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * V73 phase 3 (FR-73-18 to 20): ready-made conversations the user can start
 * from Claude's prompt menu. Each is only words for Claude: it names the
 * tools to use and says to ask before every change. Nothing runs by itself.
 * V74 (FR-74-24, FR-74-54) adds twelve: six for the plan, six for the growth systems.
 * V147 (FR-147-28) adds the Streamline review.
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
                    "Help me do my weekly review in Vision Mapping, in the five parts of the Reviews page. Call get_record with kind "
                            + "weekly_review and today's date as id, and get_insight with views dashboard and catch_up. 1. What moved: show what was finished and ask what else moved. "
                            + "2. What is stuck: go through stuck, late and waiting work, and offer a new date, done or a next step. "
                            + "3. What I learned: ask me, and show what I planned last week. 4. Next week's top three: suggest from "
                            + "what is late or due. 5. Go deeper, only if I want: next actions, checkup, inner blockers and, when "
                            + "open, the verse and next week's focus. Save with run_action kind weekly_review action save, and set "
                            + "finish only when I say I am done." + ASK_FIRST),
            new Prompt("monthly_review", "Monthly review",
                    "Look at each dream: still important, raise it, pause it, or add a new one; and what help is missing.",
                    List.of(),
                    "Help me do my monthly review in Vision Mapping. Call get_record with kind monthly_review and today's date as id "
                            + "(or a date in the month I name). Tell me briefly what was completed, stuck, overdue and waiting. "
                            + "For each dream in dreams_to_decide, ask me: keep it, revise it or pause it? Then ask what is "
                            + "missing, what new dream I want to add and my top three. Save a draft with add_review (review_type "
                            + "MONTHLY, draft true), change single details with update_review, and finish it with draft false "
                            + "only when I agree. Pausing acts on the dream when the review is finished." + ASK_FIRST),
            new Prompt("plan_12_months", "Plan 12 months",
                    "Lay out one dream's goals and steps over the next 12 months, as a timeline to check before saving.",
                    List.of(new Argument("dream", "The dream's code or title.", true)),
                    "Help me plan the next 12 months for my dream {dream} in Vision Mapping. Call get_plan for that dream to see its goals "
                            + "and steps. Suggest start and target dates month by month, keeping what must happen first "
                            + "before what depends on it. Show me the plan with preview_plan_changes and apply it with "
                            + "apply_plan_changes only after I agree." + ASK_FIRST),
            // V74 (FR-74-24): plan and help prompts.
            new Prompt("get_unstuck", "Get unstuck",
                    "Find what blocks one task or step, who can help, and draft a message to them.",
                    List.of(new Argument("item", "The blocked task or step's code, such as T-045.", true)),
                    "Help me get unstuck on {item} in Vision Mapping. Call get_item for it, then get_insight with view check_item and "
                            + "id {item}. Ask me what is missing: knowledge, skill, time, money, a decision, a partner or motivation. "
                            + "Record it as an obstacle with add_obstacle if I agree. Call get_insight with view support_match to see "
                            + "which of my partners and helpers fit, and suggest the kind of help from the resource "
                            + "vms://support-types. If I want, draft a message with draft_message and show me its email_ready part."
                            + ASK_FIRST),
            new Prompt("clarify_dream", "Clarify a dream",
                    "Ask the coaching questions until a dream passes the app's checks.",
                    List.of(new Argument("dream", "The dream's code, or a new dream in a few words.", true)),
                    "Help me make my dream {dream} clear in Vision Mapping. If it is a code, call get_item; then call get_insight with "
                            + "view check_item. Ask me the questions from the resource vms://coaching-questions, one at a time, for "
                            + "each part that is missing or weak. Check again with check_item (with draft for a new dream) until it "
                            + "passes. Then save it with add_dream or update_dream, and suggest three to five goals for me to edit."
                            + ASK_FIRST),
            new Prompt("break_down", "Break it down",
                    "Turn a goal into 3 to 10 steps, or a complex step into tasks, and show them before saving.",
                    List.of(new Argument("item", "A goal (G-) or step (S-) code.", true)),
                    "Help me break down {item} in Vision Mapping. Call get_item and get_plan for its dream. For a goal, ask which steps "
                            + "it needs and what must come first, then suggest 3 to 10 steps in order. For a step, ask whether it can "
                            + "be done in one action; if not, suggest tasks with an owner, due date and priority. Show them all with "
                            + "preview_plan_changes and apply them with apply_plan_changes only after I agree." + ASK_FIRST),
            new Prompt("build_my_plan", "Build my plan",
                    "Build one dream's plan as a draft, item by item, check it and add it when you agree.",
                    List.of(new Argument("dream", "The dream's code or title, or a new dream in a few words.", true)),
                    "Help me build my plan for {dream} in Vision Mapping. Find the dream with list_dreams; if it is new, make it "
                            + "clear and save it with add_dream when I agree. Call get_record with kind plan_draft and the dream's "
                            + "code, and continue a draft that is there. Suggest goals, then steps for each goal, then tasks for each "
                            + "complex step, then what could stop me and who could help; I decide. Write each part into the draft with "
                            + "run_action on kind plan_draft (add_goal, add_step, add_task, add_risk, add_helper, update_item, "
                            + "remove_item). Use the view dates to propose dates and the view load to check my hours a week. Call the "
                            + "view check, fix every MUST problem and ask me about each SHOULD one. Show me what Add will create, then "
                            + "run add_to_plan only after I agree, and tell me undo_last_add takes it back." + ASK_FIRST),
            new Prompt("streamline_review", "Streamline a goal or step",
                    "Make a goal or step lighter: question it, cut, simplify, speed up and automate, one stage at a time.",
                    List.of(new Argument("item", "A goal (G-) or step (S-) code. Left out, we choose one together.", false)),
                    "Help me streamline my work in Vision Mapping, on: {item}. If no goal or step is named, call list_records with kind "
                            + "streamline_candidate and let me choose. Call get_insight with view streamline_preview and its code, tell me "
                            + "what the review covers and, if one is already open, continue that one. Ask whether to start with Boil it "
                            + "down when it is big, new or stuck. Start with run_action on kind streamline_review. Before each stage call "
                            + "get_record with kind streamline_review and view next, and go through what is left with me: who asked for "
                            + "it and is it needed; what to cut, merge or keep; what to simplify; what to speed up; what to repeat, "
                            + "remind or hand over. Suggest, but let me decide. Save my answers, several at once with apply_batch when I "
                            + "agree, and finish each stage with complete_stage. Cutting archives: tell me how to bring an item back. "
                            + "At the end show the view summary." + ASK_FIRST),
            // V151 (FR-151-22).
            new Prompt("clear_obstacle", "Clear an obstacle",
                    "Take one obstacle from stuck to solved: who can help, ask them, write down the answer, close it.",
                    List.of(new Argument("obstacle", "The obstacle's id or a few words of it. Left out, we choose one together.", false)),
                    "Help me clear an obstacle in Vision Mapping: {obstacle}. If none is named, call get_insight with view priorities and "
                            + "let me choose; otherwise find it with list_records, kind obstacle. Call get_record with kind obstacle and its "
                            + "id, and tell me what blocks me, where, and its next_step. Look at the view related for what worked before. "
                            + "Then do only what next_step says. FIND_HELP: call get_insight with view support_match and link_helper. ASK: "
                            + "write the message with me and save it with run_action ask_for_help; use mark_sent only after I say I sent "
                            + "it. FOLLOW_UP: ask whether they answered. WRITE_ANSWER: save what they said with record_answer. CLOSE: ask me "
                            + "what the real cause was and set RESOLVED with update_obstacle, or ask for three other ways and set ACCEPTED. "
                            + "If finding help is work of its own, offer find_help_step or add_action." + ASK_FIRST),
            new Prompt("finish_plan_checklist", "Finish my plan checklist",
                    "See what one dream's plan still needs and finish it row by row, until the core plan is ready.",
                    List.of(new Argument("dream", "The dream's code or title. Left out, the one that needs work first.", false)),
                    "Help me finish my plan checklist in Vision Mapping, for this dream: {dream}. If none is named, call get_insight with view "
                            + "plan_status and suggest the first one. Call get_record with kind plan_status and the dream's code. Tell me in a "
                            + "few lines what is done and what is missing. Then take the row in next: ask me what belongs there, suggest "
                            + "wording or dates, and when I agree save it with the tool named in how. Read the checklist again after each "
                            + "row; never say a row is done before it says so. When the core plan is ready, offer to put first_task on today "
                            + "with add_to_today. Then ask whether I want to make it stronger: strengths and gaps, inner blockers, resources "
                            + "and people, where nothing needed is a good answer too. Show the view warnings, offer a milestone for a goal "
                            + "I reached, and offer the plan as a PDF with export_file." + ASK_FIRST),
            new Prompt("partner_outreach", "Ask a partner for help",
                    "Draft a message to a partner, ready to send by email, and mark it sent afterwards.",
                    List.of(new Argument("partner", "The partner's code or name.", true),
                            new Argument("about", "What you need help with, in a few words.", false)),
                    "Help me ask {partner} for help in Vision Mapping, about: {about}. Call find_items to find the partner and the "
                            + "goal or task it is for. Use the parts in the resource vms://message-template. Draft the message with "
                            + "draft_message, show it to me with its email_ready part, and offer to put it in my email if I have an "
                            + "email connector. Call mark_message_sent only after I say I sent it." + ASK_FIRST),
            new Prompt("plan_my_week", "Plan my week",
                    "Choose this week's work and put the dates in my calendar if I want.", List.of(),
                    "Help me plan my week in Vision Mapping. Call get_insight with view priorities, then with view catch_up, and "
                            + "list_records with kind week_plan. Suggest what to work on each day, keeping my due dates. Save the week "
                            + "plan when I agree. Then call get_insight with view calendar for this week and, if I want and I have a "
                            + "calendar connector, add the items to my calendar; otherwise offer export_file with what calendar."
                            + ASK_FIRST),
            new Prompt("bring_in_my_plan", "Bring in a plan",
                    "Turn a plan written somewhere else into dreams, goals, steps and tasks, checked before saving.",
                    List.of(new Argument("plan", "The plan, pasted as text or a list.", true)),
                    "Help me bring this plan into Vision Mapping:\n\n{plan}\n\nCall list_dreams to see what I already have. Map the "
                            + "plan onto vision area, dream, goal, step and task. Give each new item a ref and put its children "
                            + "under new:<ref>, so the order is kept. Items whose title already exists will be matched and skipped. "
                            + "Show it all with preview_plan_changes and apply it with apply_plan_changes only after I agree."
                            + ASK_FIRST),
            // V74 phase 7 (FR-74-54): the growth systems.
            new Prompt("wisdom_morning", "Wisdom morning",
                    "Start the day with today's chapter and verse, one action, and the top three.", List.of(),
                    "Help me start my day in Vision Mapping. Call get_insight with view daily_routine. If it shows today's wisdom "
                            + "(hide wisdom is off), give me the chapter, ask which verse speaks to me and what one action I will "
                            + "take from it, and save it with add_record kind verse. Then help me choose my top three with the next "
                            + "dream step first, and save them with set_today." + ASK_FIRST),
            new Prompt("wisdom_evening", "Wisdom evening",
                    "End the day: rate the top three and, if allowed, write the evening reflection.", List.of(),
                    "Help me close my day in Vision Mapping. Call get_record with kind top_three for today and ask, for each item, "
                            + "whether it was the right thing, how well it went and whether it is finished; save each with run_action "
                            + "rate. If my private reflections are allowed, ask what I put into practice today and save it as my "
                            + "Daily Log; if not, skip that part. Skip wisdom parts if hide wisdom is on." + ASK_FIRST),
            new Prompt("mentoring_session", "Mentoring session",
                    "Go through the next mentoring session and agree its action step.", List.of(),
                    "Help me with my next mentoring session in Vision Mapping. Call get_insight with view next_module, and read "
                            + "the resource vms://growth/session-path to see where it sits. Talk it through with me in my own words, "
                            + "agree the action step and how I will do it this week, and mark it done with run_action only when I "
                            + "say I did it." + ASK_FIRST),
            new Prompt("chain_cutting_week", "Chain-cutting week",
                    "Look at the focus chain, choose this week's action and the counter-statement.", List.of(),
                    "Help me work on my focus chain in Vision Mapping. Call get_record with kind chain_full_check and list_records "
                            + "with kind chain_plan. Read the resource vms://growth/six-chains. Ask me about this week's action and my "
                            + "counter-statement for the focus chain, and save them with run_action save_plan. Show the not-therapy "
                            + "note and any help lines the answer gives. Do not diagnose me." + ASK_FIRST),
            new Prompt("growth_weekly_review", "Growth weekly review",
                    "One weekly review with every figure of the three growth systems.", List.of(),
                    "Help me do my growth weekly review in Vision Mapping. Call get_insight with views weekly_summary, "
                            + "growth_dashboard and changes_since (since 7 days ago). Tell me in plain words: streak, diligence %, "
                            + "tasks done %, sessions done, partner changes, open setbacks, passion, steps done %, chain scores and "
                            + "what moved. If a passion check asks me to revisit my why, reread the dream's why with me. Ask my focus "
                            + "for next week and save the review with add_review. Skip wisdom parts if hide wisdom is on. Show the "
                            + "not-therapy note if chain scores come up." + ASK_FIRST),
            new Prompt("growth_monthly_review", "Growth monthly review",
                    "Look at the month: verse patterns, does the vision still fit, and the focus for next month.", List.of(),
                    "Help me do my growth monthly review in Vision Mapping. Call get_insight with view monthly_summary and "
                            + "list_records with kind monthly_check. Tell me the patterns in my verses (skip this if hide wisdom is on) "
                            + "and how my dreams moved. Ask whether my vision still fits and save it with run_action check_vision; "
                            + "ask my focus for next month and save it with run_action set_focus." + ASK_FIRST));

    public List<Prompt> all() {
        return PROMPTS;
    }

    @Nullable
    public Prompt find(@Nullable String name) {
        return PROMPTS.stream().filter(prompt -> prompt.name().equals(name)).findFirst().orElse(null);
    }
}
