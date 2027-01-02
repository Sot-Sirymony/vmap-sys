package com.visionmapping.service.connector.mcp;

import com.visionmapping.dto.response.LearningModuleSummaryResponse;
import com.visionmapping.service.DreamService;
import com.visionmapping.service.GoalService;
import com.visionmapping.service.LearningModuleService;
import com.visionmapping.service.ModuleJourneyService;
import com.visionmapping.service.PartnerService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.ArchiveFilter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

/**
 * V74 phase 5 and 7 (FR-74-22, 23, 25, 55): MCP resources, resource templates
 * and argument completion. The fixed resources hold the method in original
 * wording and no personal data; the templates read the person's own plan at
 * request time through the same tools, so they follow the same scopes.
 */
@Component
@RequiredArgsConstructor
public class McpResources {

    /** One fixed resource. */
    public record Resource(String uri, String name, String title, String description) {
    }

    /** One resource template for the person's own data. */
    public record Template(String uriTemplate, String name, String title, String description) {
    }

    static final String MARKDOWN = "text/markdown";
    static final String JSON = "application/json";
    static final int MAX_COMPLETIONS = 20;
    static final String PLAN_PREFIX = "vms://plan/";

    static final List<Resource> RESOURCES = List.of(
            new Resource("vms://method", "method", "The Vision Mapping method",
                    "The hierarchy from vision area to task, and the rules each level follows."),
            new Resource("vms://coaching-questions", "coaching-questions", "Coaching questions",
                    "Questions to ask for a new dream, goal, step or blocked task."),
            new Resource("vms://review-questions", "review-questions", "Review questions",
                    "The daily, weekly and monthly review questions."),
            new Resource("vms://support-types", "support-types", "Support for each obstacle type",
                    "Which kind of partner or resource fits each kind of obstacle."),
            new Resource("vms://message-template", "message-template", "Message to a partner",
                    "The parts of a request for help and the message they make."),
            new Resource("vms://growth/six-chains", "six-chains", "The six chains",
                    "The six chains that hold people back, and the 18 statements of the full check."),
            new Resource("vms://growth/profiles", "profiles", "Drifter, pursuer, achiever",
                    "The ten profile statements and what each profile means."),
            new Resource("vms://growth/diligence", "diligence", "Diligence questions",
                    "The ten diligence checks of a review."),
            new Resource("vms://growth/session-path", "session-path", "Mentoring sessions",
                    "The mentoring sessions in order, with each one's action step."),
            new Resource("vms://growth/launch-stages", "launch-stages", "Launch stages",
                    "How far a dream is, from launch pad to orbit."));

    static final List<Template> TEMPLATES = List.of(
            new Template(PLAN_PREFIX + "{dream}", "plan", "Plan of one dream",
                    "One dream's goals, steps and tasks, read when asked. Give the dream code, such as D-001."),
            new Template("vms://today", "today", "Today",
                    "Today's focus, what is due and what fell behind, read when asked."),
            new Template("vms://week", "week", "This week",
                    "This week's plan, read when asked."));

    static final String METHOD = """
            # The Vision Mapping method

            A plan turns a hope into work you can do this week:

            Vision area → Dream → Goal → Step → Task → Partner or resource → Schedule → Progress → Review

            - **Vision area**: a large part of life or work, such as Career, Health or Family.
            - **Dream**: an outcome you want, under one area. It needs a why and a picture of success before it becomes goals.
            - **Goal**: a specific result the dream needs. A dream has several.
            - **Step**: one stage of work towards a goal. If a step cannot be done in one action, it is complex and is broken into tasks.
            - **Task**: one small action, with an owner, due date, priority, status and progress.
            - **Partner or resource**: a person, organisation, tool, book or fund that can help.
            - **Review**: a regular look back: what moved, what is late or blocked, what changes next.

            Rules:
            1. Each item has one parent: a dream one area, a goal one dream, a step one goal, a task one step.
            2. A blocked task needs a reason.
            3. A goal is completed only when its steps and tasks are, or when the person confirms an override.
            4. Late means past its date and not completed.
            5. Progress rolls up: a step is the average of its tasks, a goal of its steps, a dream of its goals.
            6. Dreams and goals describe outcomes; blockers are recorded on steps and tasks.
            7. Nothing is deleted: items are archived and can be restored.
            """;

    static final String COACHING = """
            # Coaching questions

            ## A new dream
            - What exactly do you want to achieve?
            - Why does it matter to you?
            - What will success look like?
            - By when?
            - Which area of life or work is it in?

            ## A new goal
            - Which steps does it need?
            - What must happen first?
            - Which steps need something you do not have yet?
            - Who can help?

            ## A new step
            - Is it simple or complex?
            - Can it be done in one action?
            - Does it need several tasks?

            ## A blocked task
            What is missing: knowledge, skill, time, money, a decision, a partner, or motivation?
            """;

    static final String REVIEWS = """
            # Review questions

            ## Daily
            - What did I complete today?
            - Which task moved forward?
            - What is late?
            - What is blocked?
            - What is the next action tomorrow?

            ## Weekly
            The five parts of the guided review (kind weekly_review):
            - What moved?
            - What is stuck, late or waiting for a reply?
            - What did I learn?
            - What are next week's top three?
            - Go deeper, optional: next actions, checkup, inner blockers, verse and focus.

            ## Monthly
            - Which dreams still matter?
            - Which dreams should be raised?
            - Which should be paused or let go?
            - What new dream should be added?
            - Which partners or resources are missing?
            """;

    static final String SUPPORT = """
            # Support for each obstacle type

            | Obstacle | Look for |
            |---|---|
            | Knowledge | a mentor or expert |
            | Skill | a technical expert or trainer |
            | Time | someone to delegate to, or an assistant |
            | Money | a financial partner or sponsor |
            | Motivation | an accountability partner |
            | Decision | an advisor |
            | Partner | a go-between who knows them, or another partner |
            | System | a tool, process or rule that removes the friction |
            | Other | ask who has solved something like it before |
            """;

    static final String MESSAGE = """
            # A message to a partner

            Parts: audience, purpose, hook, problem, request, benefit to the partner, expected outcome, full message.

            Shape of the message:

            > Dear [name],
            >
            > I am working on [dream or goal]. The main purpose is [purpose]. I would appreciate your support with [request].
            > Your guidance would help [expected outcome]. This may also benefit you by [benefit].
            >
            > Would you be available for [a specific meeting or request]?
            >
            > Best regards,
            > [your name]

            Keep it short and respectful, make one clear request, and never sound demanding.
            """;

    /** The same statements as the app's full check (frontend utils/growthContent.ts), three per chain in order. */
    static final List<String> FULL_CHECK = List.of(
            "I accept \"good enough\" when I know I could do better.",
            "I talk myself out of bigger plans because the current ones feel safe.",
            "I expect about the same results next year as this year.",
            "I put off trying something because it might not work.",
            "I prepare for a long time so that I do not have to start.",
            "A past failure still decides what I am willing to try.",
            "What others might say stops me from acting.",
            "I keep my plans quiet so nobody can judge them.",
            "A critical comment stays with me for days.",
            "Urgent small things fill my day before the important work.",
            "I say yes to requests that pull me away from my dream.",
            "At the end of a week I cannot name what moved my dream forward.",
            "When progress is slow, I lose interest.",
            "I start new plans more often than I finish old ones.",
            "One bad week makes me want to quit.",
            "I find it hard to describe exactly what I want.",
            "My dream changes depending on my mood.",
            "I do not know when I want to reach my dream.");

    static final String PROFILES = """
            # Drifter, pursuer, achiever

            Ten statements, each scored 1 (not like me) to 5 (very like me):

            1. I can say in one sentence what I want my life to look like in five years.
            2. I write my goals down and look at them every week.
            3. I finish what I start, even when the first excitement has gone.
            4. I ask people who have done it before for advice.
            5. I plan tomorrow before tomorrow begins.
            6. A setback makes me change the plan, not drop the dream.
            7. I spend most of my time on what matters most, not on what is loudest.
            8. I learn something new for my goals every month.
            9. I keep the promises I make to myself.
            10. I can name the people who will help me reach my dream.

            | Total | Profile | What helps |
            |---|---|---|
            | 40 to 50 | Achiever | You already act on a clear plan. Keep your daily rhythm and stretch one goal. |
            | 25 to 39 | Pursuer | You are moving. A clearer plan and one helper will speed you up. |
            | 10 to 24 | Drifter | Start small: one clear dream, one goal, one step this week. |

            This is a starting point for a conversation, not a judgement of the person.
            """;

    static final String DILIGENCE = """
            # Diligence questions

            Each is answered yes or no in a review:

            1. My vision for this area is still clear and specific.
            2. I worked from a plan instead of just reacting.
            3. I used tools or partners where they beat solo effort.
            4. The highest-priority work got my best hours.
            5. Nothing I am doing the hard way has an obvious smarter route.
            6. I planned this properly before starting, with input where I needed it.
            7. I did the work to a standard I would stand behind.
            8. I moved on this promptly rather than letting it sit.
            9. I used my time and tools well, without waste.
            10. The result is actually solid, not just finished.
            """;

    static final String LAUNCH = """
            # Launch stages

            A dream's stage is its goals done divided by all its goals:

            | Done | Stage |
            |---|---|
            | 0 to 24% | Launch pad |
            | 25 to 49% | Lift-off |
            | 50 to 74% | Climb |
            | 75 to 99% | Near orbit |
            | 100% | Orbit |
            """;

    private final McpToolService tools;
    private final ObjectMapper objectMapper;
    private final LearningModuleService modules;
    private final DreamService dreams;
    private final GoalService goals;
    private final VisionStepService steps;
    private final TaskItemService tasks;
    private final PartnerService partners;

    public List<Resource> all() {
        return RESOURCES;
    }

    public List<Template> templates() {
        return TEMPLATES;
    }

    /** The resource's text and its MIME type; throws for an unknown URI. */
    public Map.Entry<String, String> read(@Nullable String uri) {
        if (uri == null || uri.isBlank()) {
            throw new McpToolException("Give the resource's uri, such as vms://method.");
        }
        Map<String, Supplier<String>> fixed = new LinkedHashMap<>();
        fixed.put("vms://method", () -> METHOD);
        fixed.put("vms://coaching-questions", () -> COACHING);
        fixed.put("vms://review-questions", () -> REVIEWS);
        fixed.put("vms://support-types", () -> SUPPORT);
        fixed.put("vms://message-template", () -> MESSAGE);
        fixed.put("vms://growth/six-chains", McpResources::sixChains);
        fixed.put("vms://growth/profiles", () -> PROFILES);
        fixed.put("vms://growth/diligence", () -> DILIGENCE);
        fixed.put("vms://growth/session-path", this::sessionPath);
        fixed.put("vms://growth/launch-stages", () -> LAUNCH);
        Supplier<String> text = fixed.get(uri);
        if (text != null) {
            return Map.entry(MARKDOWN, text.get());
        }
        // FR-74-23: the person's own data, read now through the same tools and scopes.
        if (uri.startsWith(PLAN_PREFIX) && uri.length() > PLAN_PREFIX.length()) {
            return Map.entry(JSON, call("get_plan", Map.of("dream", uri.substring(PLAN_PREFIX.length()))));
        }
        if ("vms://today".equals(uri)) {
            return Map.entry(JSON, call("get_today", Map.of()));
        }
        if ("vms://week".equals(uri)) {
            return Map.entry(JSON, call("list_records", Map.of("kind", "week_plan")));
        }
        throw new McpToolException("Unknown resource: " + uri);
    }

    static String sixChains() {
        StringBuilder text = new StringBuilder("""
                # The six chains

                Six habits of mind that hold a dream back. The full check scores three statements per chain from 1 (not true \
                of me) to 10 (very true of me); a chain's score is their average, so a high score means the chain holds you \
                back more. The highest is the focus chain (a tie goes to the earlier chain). The check can be taken again \
                after 30 days.

                """);
        List<ModuleJourneyService.Chain> chains = ModuleJourneyService.CHAINS;
        for (int i = 0; i < chains.size(); i++) {
            text.append("## ").append(i + 1).append(". ").append(chains.get(i).label()).append('\n');
            for (int j = 0; j < 3; j++) {
                text.append("- ").append(FULL_CHECK.get(i * 3 + j)).append('\n');
            }
            text.append('\n');
        }
        text.append("This is not therapy. If a score is very high and life feels heavy, talking to someone you trust or a "
                + "local help line can help.\n");
        return text.toString();
    }

    private String sessionPath() {
        StringBuilder text = new StringBuilder("# Mentoring sessions\n\nIn order, with each session's action step.\n\n");
        for (LearningModuleSummaryResponse module : modules.listModules("en")) {
            text.append(module.position()).append(". **").append(module.title()).append("**");
            if (module.actionStep() != null && !module.actionStep().isBlank()) {
                text.append(": ").append(module.actionStep());
            }
            text.append('\n');
        }
        return text.toString();
    }

    private String call(String tool, Map<String, String> arguments) {
        McpTool found = tools.find(tool);
        if (found == null) {
            throw new McpToolException("Unknown resource.");
        }
        ObjectNode args = objectMapper.createObjectNode();
        arguments.forEach(args::put);
        try {
            return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(tools.call(found, args));
        } catch (tools.jackson.core.JacksonException failed) {
            throw new IllegalStateException(failed);
        }
    }

    /**
     * FR-74-25: up to 20 of the person's own codes for a prompt or resource
     * argument that takes one, matched on the code or the title.
     */
    public List<String> complete(@Nullable String argument, @Nullable String value) {
        String wanted = value == null ? "" : value.strip().toLowerCase(Locale.ROOT);
        String name = argument == null ? "" : argument.toLowerCase(Locale.ROOT);
        List<String[]> pairs = new ArrayList<>();
        if (name.contains("dream")) {
            dreams.listDreams(ArchiveFilter.ACTIVE_ONLY).forEach(d -> pairs.add(new String[] {d.code(), d.title()}));
        } else if (name.contains("goal")) {
            goals.listGoals(ArchiveFilter.ACTIVE_ONLY).forEach(g -> pairs.add(new String[] {g.code(), g.title()}));
        } else if (name.contains("step")) {
            steps.listSteps(ArchiveFilter.ACTIVE_ONLY).forEach(s -> pairs.add(new String[] {s.code(), s.title()}));
        } else if (name.contains("task")) {
            tasks.listTasks(ArchiveFilter.ACTIVE_ONLY).forEach(t -> pairs.add(new String[] {t.code(), t.title()}));
        } else if (name.contains("partner")) {
            partners.listPartners(Pageable.ofSize(200), ArchiveFilter.ACTIVE_ONLY, null)
                    .forEach(p -> pairs.add(new String[] {p.code(), p.name()}));
        } else {
            return List.of();
        }
        List<String> found = new ArrayList<>();
        for (String[] pair : pairs) {
            if (found.size() >= MAX_COMPLETIONS) {
                break;
            }
            String code = pair[0] == null ? "" : pair[0];
            String title = pair[1] == null ? "" : pair[1];
            if (wanted.isEmpty() || code.toLowerCase(Locale.ROOT).startsWith(wanted)
                    || title.toLowerCase(Locale.ROOT).contains(wanted)) {
                found.add(code);
            }
        }
        return found;
    }
}
