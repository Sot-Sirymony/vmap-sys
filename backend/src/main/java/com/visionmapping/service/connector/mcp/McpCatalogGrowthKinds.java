package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.optionalBoolean;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalDate;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalInt;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalText;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.NOT_UNDONE;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.actions;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onKind;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.onRecord;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.one;
import static com.visionmapping.service.connector.mcp.McpCatalogHelp.text;

import com.visionmapping.dto.request.GrowthRequests;
import com.visionmapping.dto.request.IssueReportRequest;
import com.visionmapping.dto.request.PlanShareRequest;
import com.visionmapping.dto.response.GrowthResponses;
import com.visionmapping.entity.enums.EntryTaskKind;
import com.visionmapping.dto.response.PlanShareResponse;
import com.visionmapping.service.DailyLogService;
import com.visionmapping.service.GrowthAssessmentService;
import com.visionmapping.service.GrowthLogService;
import com.visionmapping.service.GrowthSettingsService;
import com.visionmapping.service.GrowthSummaryService;
import com.visionmapping.service.IssueReportService;
import com.visionmapping.service.PlanShareService;
import com.visionmapping.service.ProgressLogService;
import com.visionmapping.service.TodayPreferencesService;
import com.visionmapping.service.TopThreeService;
import com.visionmapping.service.VerseService;
import com.visionmapping.service.connector.ConnectorScopes;
import com.visionmapping.service.support.ArchiveFilter;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V74 phases 3 and 7 (FR-74-12 to 16, FR-74-31 to 50): the three growth
 * systems (wisdom, super-achiever, dream conversion) and the smaller kinds
 * V73 left out (verses, issue reports, share links, Today preferences,
 * progress notes). Plan data here needs only the plan permissions
 * (D-74-04, D-74-05); the criticism log is a reflection that also needs its
 * own box, and never shows who said it (FR-74-50).
 */
@Component
@RequiredArgsConstructor
@SuppressWarnings("java:S107")
public class McpCatalogGrowthKinds implements McpCatalogContributor {

    /** Q-74-07: how an issue report sent from Claude is tagged for the admin. */
    static final String FROM_CLAUDE = "claude-connector";
    /** NFR-74-05: issue reports Claude may send a day for one person. */
    static final int MAX_REPORTS_A_DAY = 5;
    /** FR-74-50: what a criticism entry added through Claude records as its source, which Claude never sees. */
    static final String SOURCE_NOT_SHARED = "Not shared with Claude";
    /** FR-74-56: shown with every chain score, chain plan and criticism entry. */
    static final String NOT_THERAPY = "This is a self-help tool, not therapy or a diagnosis. If you feel unsafe or overwhelmed, "
            + "talk to someone you trust or a professional.";
    static final int HIGH_CHAIN_SCORE = 9;
    static final String NEEDS_SHARING = "Claude may not make share links. To allow it, disconnect in Vision Mapping (Account → "
            + "Connected apps), connect again and tick \"Create links that show my plan or reports to people outside VMS\".";

    private final DailyLogService dailyLog;
    private final TopThreeService topThree;
    private final VerseService verses;
    private final GrowthSummaryService summary;
    private final GrowthSettingsService settings;
    private final GrowthAssessmentService assessment;
    private final GrowthLogService growthLog;
    private final TodayPreferencesService todayPreferences;
    private final IssueReportService issueReports;
    private final PlanShareService planShares;
    private final ProgressLogService progressLogs;
    private final McpSupport support;
    private final McpEntryTasks entryTasks;

    /** D-74-05: the plan parts of a Daily Log day; the reflection parts stay on the daily_log kind. */
    public record DailyPlanParts(Boolean readDone, @Size(max = 1000) String actionText, Long topStepId, Boolean stepDone,
                                 @Min(0) @Max(1440) Integer minutes) {
    }

    /** FR-74-50: a criticism entry as Claude may set it: everything but who said it. */
    public record CriticismInput(LocalDate entryDate, @Size(max = 2000) String whatSaid, @Size(max = 2000) String usefulPart,
                                 @Size(max = 2000) String changePlanned) {
    }

    @Override
    public int order() {
        return 40;
    }

    @Override
    public List<McpCatalogKind> kinds() {
        return List.of(dailyPlanKind(), topThreeKind(), verseKind(), monthlyCheckKind(), profileKind(), fullCheckKind(),
                chainPlanKind(), passionKind(), goalGapKind(), criticismKind(), todayPreferencesKind(), issueReportKind(),
                planShareKind(), progressNoteKind());
    }

    boolean hideWisdom() {
        return settings.settings().hideWisdom();
    }

    // ------------------------------------------------------------------ wisdom

    private McpCatalogKind dailyPlanKind() {
        return McpCatalogKind.builder()
                .name("daily_plan_parts").store("DAILYPLAN").label("Daily Log plan parts")
                .description("A day's wisdom routine without its reflection (V67): Proverbs chapter, verse of the day, the reading "
                        + "done, today's action, the top step and minutes, the five steps done and the streak. id is the date.")
                .key(McpCatalogKind.Key.DATE)
                .requestType(DailyPlanParts.class)
                .list(query -> one(planParts(dailyLog.day(null))))
                .get(day -> planParts(dailyLog.day(LocalDate.ofEpochDay(day))))
                .editBase(McpCatalogGrowthKinds::partsBase)
                .update((day, request) -> {
                    DailyPlanParts parts = (DailyPlanParts) request;
                    return planParts(dailyLog.save(LocalDate.ofEpochDay(day), new GrowthRequests.DailyEntryRequest(parts.readDone(),
                            parts.actionText(), parts.topStepId(), parts.stepDone(), parts.minutes(), null, null, null, null)));
                })
                .build();
    }

    /** FR-74-31: the day's plan parts, with no reflection text; no verses or Proverbs when wisdom is hidden (FR-74-37). */
    Map<String, Object> planParts(GrowthResponses.DailyLogResponse log) {
        Map<String, Object> parts = new LinkedHashMap<>();
        parts.put("date", log.date());
        boolean hidden = hideWisdom();
        if (!hidden) {
            parts.put("chapter", "Proverbs " + log.chapter());
            parts.put("verseOfDay", log.verseOfDay() == null ? null
                    : Map.of("reference", log.verseOfDay().reference(), "ownWords", Objects.toString(log.verseOfDay().ownWords(), "")));
            parts.put("extraChapters", log.extraReading().stream().map(GrowthResponses.ExtraChapter::chapter).toList());
        }
        GrowthResponses.DailyEntryView entry = log.entry();
        parts.put("readDone", entry != null && entry.readDone());
        parts.put("actionText", entry == null ? null : entry.actionText());
        parts.put("topStep", entry == null ? null : entry.topStep());
        parts.put("topStepId", entry == null || entry.topStep() == null ? null : entry.topStep().id());
        parts.put("stepDone", entry != null && entry.stepDone());
        parts.put("minutes", entry == null ? null : entry.minutes());
        parts.put("suggestedStep", log.suggestedStep());
        parts.put("stepsDone", Map.of("read", log.read(), "capture", log.captured(), "plan", log.planned(),
                "reflect", log.reflected()));
        parts.put("complete", log.complete());
        parts.put("streak", log.streak());
        if (hidden) {
            parts.put("note", "The user hid wisdom in Settings: do not offer verses or Proverbs.");
        }
        return parts;
    }

    @SuppressWarnings("unchecked")
    static Object partsBase(Object current) {
        Map<String, Object> view = current instanceof Map<?, ?> map ? (Map<String, Object>) map : Map.of();
        Map<String, Object> base = new LinkedHashMap<>();
        for (String field : List.of("readDone", "actionText", "topStepId", "stepDone", "minutes")) {
            base.put(field, view.get(field));
        }
        return base;
    }

    private McpCatalogKind topThreeKind() {
        Map<String, Object> rate = Map.of(
                "item", prop("string", "The step or task code, such as T-004."),
                "right_thing", prop("boolean", "Was it the right thing to do?"),
                "quality", prop("integer", "Quality, 1 to 5."),
                "finished", prop("boolean", "Was it finished?"));
        return McpCatalogKind.builder()
                .name("top_three").store("TOPTHREE").label("day's top three")
                .description("A day's top three with diligence ratings (right thing, quality 1-5, finished) and the week's task "
                        + "diligence %. id is the date. Change the three with set_today.")
                .key(McpCatalogKind.Key.DATE)
                .list(query -> one(topThree.day(null)))
                .get(day -> topThree.day(LocalDate.ofEpochDay(day)))
                .actions(actions(onRecord("rate", "Rates one of the day's top three (FR-74-33).", rate, List.of("item"),
                        "Rate it again to change it.", (day, in) -> {
                            McpRecords.Found found = support.records().findByCode(text(in, "item"));
                            if (found.kind() != McpKind.TASK && found.kind() != McpKind.STEP) {
                                throw new McpToolException("Only steps and tasks are in the top three.");
                            }
                            return topThree.score(LocalDate.ofEpochDay(day), support.valid(new GrowthRequests.FocusScoreRequest(
                                    found.kind().name(), support.records().id(found.record()), optionalBoolean(in, "right_thing"),
                                    optionalInt(in, "quality"), optionalBoolean(in, "finished"))));
                        })))
                .build();
    }

    private McpCatalogKind verseKind() {
        return McpCatalogKind.builder()
                .name("verse").store("VERSE").label("verse")
                .description("A saved verse in the user's own words, with its life area and whether it is the verse of the day "
                        + "(one a day). chapter and verse_number link it to Proverbs.")
                .requestType(GrowthRequests.VerseRequest.class)
                .list(query -> verses.list(null, null, ArchiveFilter.of(query.includeArchived())))
                .add((parent, request) -> verses.create((GrowthRequests.VerseRequest) request))
                .update((id, request) -> verses.update(id, (GrowthRequests.VerseRequest) request))
                // V147 (FR-147-27): archived and restored as in the app (V107).
                .archive(verses::archive).restore(verses::restore)
                .actions(actions(onRecord("remove_translation", "Takes the Khmer translation off the verse.", Map.of(), List.of(),
                        "Translate it again in the app.", (id, in) -> verses.removeTranslation(id))))
                .bulk(true)
                .build();
    }

    private McpCatalogKind monthlyCheckKind() {
        Map<String, Object> month = Map.of("month", prop("string", "Optional month, YYYY-MM; this month when left out."));
        Map<String, Object> vision = new LinkedHashMap<>(month);
        vision.put("still_fits", prop("boolean", "true: the dream still fits; false: the user updated it."));
        Map<String, Object> focus = new LinkedHashMap<>(month);
        focus.put("focus", prop("string", "Focus for next month; \"\" clears it."));
        return McpCatalogKind.builder()
                .name("monthly_check").store("MONTHLY").label("monthly check")
                .description("The month's review (V67): verses by life area, diligence, steps done, the vision check and next "
                        + "month's focus. The app unlocks it on the month's last day.")
                .key(McpCatalogKind.Key.SINGLE)
                .list(query -> one(summary.monthly(null)))
                .get(ignored -> summary.monthly(null))
                .actions(actions(
                        onKind("check_vision", "Saves the month's vision check (FR-74-35).", vision, List.of("still_fits"),
                                NOT_UNDONE, (ignored, in) -> summary.checkVision(monthOf(in),
                                        Boolean.TRUE.equals(optionalBoolean(in, "still_fits")))),
                        onKind("set_focus", "Saves next month's focus (FR-74-35).", focus, List.of(), NOT_UNDONE,
                                (ignored, in) -> summary.saveFocus(monthOf(in), optionalText(in, "focus")))))
                .build();
    }

    private String monthOf(JsonNode in) {
        String month = optionalText(in, "month");
        return month == null ? support.today().toString().substring(0, 7) : month;
    }

    // ----------------------------------------------------------- super-achiever

    private McpCatalogKind profileKind() {
        return McpCatalogKind.builder()
                .name("profile_assessment").store("PROFILE").label("achiever profile")
                .description("The 10-question achiever profile (drifter, pursuer, achiever), answers 1 to 5. A retake opens 90 "
                        + "days after the last one; the app refuses earlier with the date.")
                .key(McpCatalogKind.Key.SINGLE)
                .requestType(GrowthRequests.ProfileAssessmentRequest.class)
                .list(query -> one(assessment.profile()))
                .get(ignored -> assessment.profile())
                .add((parent, request) -> assessment.takeProfile((GrowthRequests.ProfileAssessmentRequest) request))
                .build();
    }

    private McpCatalogKind passionKind() {
        return McpCatalogKind.builder()
                .name("passion_check").store("PASSION").label("passion check")
                .description("This week's passion check: energy 1 to 5 and why the dream matters. Two checks in a row at 2 or "
                        + "lower set revisit_prompt: then reread the dream's why with the user. update_record saves this week.")
                .key(McpCatalogKind.Key.SINGLE)
                .requestType(GrowthRequests.PassionCheckRequest.class)
                .list(query -> one(growthLog.passion()))
                .get(ignored -> growthLog.passion())
                .editBase(this::passionBase)
                .update((ignored, request) -> growthLog.savePassion((GrowthRequests.PassionCheckRequest) request))
                .build();
    }

    Object passionBase(Object current) {
        if (current instanceof GrowthResponses.PassionCheckResponse passion && passion.thisWeek() != null) {
            JsonNode week = support.merge().tree(passion.thisWeek());
            Map<String, Object> base = new LinkedHashMap<>();
            base.put("energy", week.path("energy").isNumber() ? week.get("energy").asInt(0) : null);
            base.put("whyMatters", week.path("whyMatters").asString(null));
            return base;
        }
        return Map.of();
    }

    private McpCatalogKind goalGapKind() {
        return McpCatalogKind.builder()
                .name("goal_gap").store("GOALGAP").label("goal gap")
                .description("A skill or resource a goal needs that the user does not have yet, with its source: a partner, a "
                        + "helper or text (V68). A gap with no source is flagged source needed (D-74-04: plan data).")
                .parent(McpKind.GOAL).parentField("goalId")
                .requestType(GrowthRequests.GoalGapRequest.class)
                .list(query -> growthLog.gaps(query.parentId()))
                .add((goalId, request) -> growthLog.createGap((GrowthRequests.GoalGapRequest) request))
                .update((id, request) -> growthLog.updateGap(id, (GrowthRequests.GoalGapRequest) request))
                .remove(growthLog::archiveGap)
                .actions(actions(
                        onRecord("close", "Marks the gap closed.", Map.of(), List.of(), "Undo with reopen.",
                                (id, in) -> growthLog.setGapClosed(id, true)),
                        onRecord("reopen", "Marks the gap open again.", Map.of(), List.of(), "Undo with close.",
                                (id, in) -> growthLog.setGapClosed(id, false))))
                .build();
    }

    // --------------------------------------------------------- dream conversion

    private McpCatalogKind fullCheckKind() {
        return McpCatalogKind.builder()
                .name("chain_full_check").store("CHAINFULL").label("six-chain full check")
                .description("The 18-question six-chain check (V69): three answers 1 to 10 per chain, in chain order (settling, "
                        + "fear, criticism, priorities, persistence, vision). The app scores it, picks the focus chain and refuses "
                        + "a retake inside 30 days. Always show not_therapy to the user.")
                .key(McpCatalogKind.Key.SINGLE)
                .requestType(GrowthRequests.ChainFullCheckRequest.class)
                .list(query -> one(withNotTherapy(assessment.fullCheck())))
                .get(ignored -> withNotTherapy(assessment.fullCheck()))
                .add((parent, request) -> withNotTherapy(assessment.takeFullCheck((GrowthRequests.ChainFullCheckRequest) request)))
                .build();
    }

    private McpCatalogKind chainPlanKind() {
        Map<String, Object> plan = Map.of(
                "chain", prop("string", "The chain: settling, fear, criticism, priorities, persistence or vision."),
                "limiting_belief", prop("string", "The belief that holds the user back."),
                "counter_statement", prop("string", "The true statement that answers it."),
                "week_action", prop("string", "This week's one action."),
                "status", prop("string", "NOT_STARTED, IN_PROGRESS or DONE."));
        Map<String, Object> done = Map.of(
                "week_action_id", prop("integer", "This week's action id, from the plan's week_action_id."),
                "done", prop("boolean", "true to tick it, false to untick it."));
        return McpCatalogKind.builder()
                .name("chain_plan").store("CHAINPLAN").label("chain-cutting plans")
                .description("The six chain-cutting plans, focus chain first: limiting belief, counter-statement, this week's "
                        + "action and its done tick, score history (V69). Always show not_therapy to the user.")
                .key(McpCatalogKind.Key.SINGLE)
                .list(query -> one(withNotTherapy(assessment.plans())))
                .get(ignored -> withNotTherapy(assessment.plans()))
                .actions(actions(
                        onKind("save_plan", "Saves one chain's plan; fields left out keep what is saved.", plan,
                                List.of("chain"), NOT_UNDONE, (ignored, in) -> withNotTherapy(savePlan(in))),
                        onKind("week_action_done", "Ticks or unticks this week's chain action (V69).", done,
                                List.of("week_action_id", "done"), "Undo with done false (or true).",
                                (ignored, in) -> withNotTherapy(assessment.setWeekActionDone(in.get("week_action_id").asLong(0),
                                        in.get("done").asBoolean(false)))), entryTasks.linkWeekAction()))
                .views(Map.of("linked_tasks", ignored -> entryTasks.linkedWeekActions()))
                .build();
    }

    private List<GrowthResponses.ChainPlanResponse> savePlan(JsonNode in) {
        String chain = text(in, "chain").strip().toLowerCase(Locale.ROOT);
        String key = chain.endsWith("score") ? chain : chain + "Score";
        GrowthResponses.ChainPlanResponse current = assessment.plans().stream()
                .filter(plan -> plan.chainKey().equalsIgnoreCase(key)).findFirst()
                .orElseThrow(() -> new McpToolException("Unknown chain " + chain
                        + ". Choose settling, fear, criticism, priorities, persistence or vision."));
        String status = Objects.requireNonNullElse(optionalText(in, "status"),
                Objects.requireNonNullElse(current.status(), "NOT_STARTED"));
        return assessment.savePlan(current.chainKey(), support.valid(new GrowthRequests.ChainPlanRequest(
                keep(in, "limiting_belief", current.limitingBelief()), keep(in, "counter_statement", current.counterStatement()),
                keep(in, "week_action", current.weekAction()), status.toUpperCase(Locale.ROOT))));
    }

    @Nullable
    private static String keep(JsonNode in, String field, @Nullable String saved) {
        return in.has(field) ? optionalText(in, field) : saved;
    }

    /** FR-74-56: chain answers carry the not-therapy note, and the help lines when a chain is 9 or more. */
    Map<String, Object> withNotTherapy(Object result) {
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("result", result);
        answer.put("not_therapy", NOT_THERAPY);
        JsonNode tree = support.merge().tree(result);
        if (highScore(tree)) {
            String lines = assessment.fullCheck().helpLines();
            if (lines != null && !lines.isBlank()) {
                answer.put("help_lines", lines);
            }
        }
        return answer;
    }

    static boolean highScore(JsonNode node) {
        if (node.isObject()) {
            for (Map.Entry<String, JsonNode> field : node.properties()) {
                if ((field.getKey().endsWith("Score") || "score".equals(field.getKey())) && field.getValue().isNumber()
                        && field.getValue().asInt(0) >= HIGH_CHAIN_SCORE) {
                    return true;
                }
                if (highScore(field.getValue())) {
                    return true;
                }
            }
        } else if (node.isArray()) {
            for (JsonNode item : node) {
                if (highScore(item)) {
                    return true;
                }
            }
        }
        return false;
    }

    private McpCatalogKind criticismKind() {
        Map<String, Object> made = Map.of(
                "made", prop("boolean", "true when the user made the change; false clears it."),
                "made_on", prop("string", "Optional day, YYYY-MM-DD; today when left out."));
        return McpCatalogKind.builder()
                .name("criticism_entry").store("CRITICISM").label("criticism entry")
                .description("A criticism the user heard: what was said, what is useful in it and what they will change (V69). "
                        + "Who said it is never shared. Needs its own permission. Always show not_therapy to the user.")
                .reflection(true).extraScope(ConnectorScopes.CRITICISM)
                .requestType(CriticismInput.class)
                .hidden(Set.of("source"))
                .list(query -> growthLog.criticism(ArchiveFilter.of(query.includeArchived())))
                .add((parent, request) -> {
                    CriticismInput input = (CriticismInput) request;
                    if (input.whatSaid() == null || input.whatSaid().isBlank()) {
                        throw new McpToolException("Give what_said: what the criticism was.");
                    }
                    return growthLog.createCriticism(support.valid(new GrowthRequests.CriticismRequest(input.entryDate(),
                            SOURCE_NOT_SHARED, input.whatSaid(), input.usefulPart(), input.changePlanned())));
                })
                .update((id, request) -> {
                    CriticismInput input = (CriticismInput) request;
                    GrowthResponses.CriticismResponse current = growthLog.criticism(ArchiveFilter.ACTIVE_ONLY).stream()
                            .filter(entry -> id.equals(entry.id())).findFirst()
                            .orElseThrow(() -> McpToolException.notFound("No criticism entry has the id " + id + "."));
                    return growthLog.updateCriticism(id, support.valid(new GrowthRequests.CriticismRequest(input.entryDate(),
                            current.source(), input.whatSaid(), input.usefulPart(), input.changePlanned())));
                })
                .archive(growthLog::archiveCriticism).restore(growthLog::restoreCriticism)
                .actions(actions(onRecord("change_made", "Ticks or unticks \"I made this change\" (V69).", made, List.of("made"),
                        "Undo with made false.", (id, in) -> growthLog.setChangeMade(id, in.get("made").asBoolean(false),
                                optionalDate(in, "made_on"))), entryTasks.linkAction(EntryTaskKind.CRITICISM)))
                .views(Map.of("task", id -> entryTasks.linked(EntryTaskKind.CRITICISM, id)))
                .build();
    }

    // ------------------------------------------------------------- other kinds

    private McpCatalogKind todayPreferencesKind() {
        return McpCatalogKind.builder()
                .name("today_preferences").store("TODAYPREF").label("Today preferences")
                .description("How the user set Today up: blocks hidden and whether the app opens on Today. Read only: plan the "
                        + "day the same way (FR-74-15).")
                .key(McpCatalogKind.Key.SINGLE)
                .list(query -> one(todayPreferences.get()))
                .get(ignored -> todayPreferences.get())
                .build();
    }

    private McpCatalogKind issueReportKind() {
        return McpCatalogKind.builder()
                .name("issue_report").store("ISSUE").label("issue report")
                .description("The user's own bug reports and ideas about Vision Mapping. Ask the user before sending one; it is "
                        + "tagged as sent from Claude. At most 5 a day.")
                .requestType(IssueReportRequest.class)
                .hidden(Set.of("appVersion"))
                .list(query -> issueReports.listMyReports(ArchiveFilter.of(query.includeArchived())))
                .get(issueReports::getReport)
                .add((parent, request) -> {
                    IssueReportRequest report = (IssueReportRequest) request;
                    LocalDate today = support.today();
                    ZoneId zone = support.zone();
                    long sentToday = issueReports.listMyReports(ArchiveFilter.ACTIVE_ONLY).stream()
                            .filter(sent -> FROM_CLAUDE.equals(sent.appVersion()))
                            .filter(sent -> sent.createdAt() != null && today.equals(sent.createdAt().atZone(zone).toLocalDate()))
                            .count();
                    if (sentToday >= MAX_REPORTS_A_DAY) {
                        throw new McpToolException("Claude already sent " + MAX_REPORTS_A_DAY
                                + " reports today. Send more from the app, or tomorrow.");
                    }
                    return issueReports.createReport(new IssueReportRequest(report.reportType(), report.title(),
                            report.description(), report.severity(), report.contextRoute(), FROM_CLAUDE));
                })
                .archive(issueReports::archiveReport).restore(issueReports::restoreReport)
                .build();
    }

    private McpCatalogKind planShareKind() {
        Map<String, Object> create = Map.of(
                "dream", prop("string", "The dream's code, such as D-001."),
                "message", prop("string", "Optional note shown with the plan."),
                "expires_in_days", prop("integer", "Optional: days the link works, 1 to 365."));
        return McpCatalogKind.builder()
                .name("plan_share").store("PLANSHARE").label("plan share link")
                .description("Links that show one dream's plan to people outside VMS. Revoking needs only the right to change "
                        + "the plan; creating one needs the user's sharing permission and their yes in the chat.")
                .hidden(Set.of("token"))
                .list(query -> planShares.list(null))
                .actions(actions(
                        onRecord("revoke", "Stops a share link working at once.", Map.of(), List.of(), NOT_UNDONE,
                                (id, in) -> planShares.revoke(id)),
                        onKind("create_link", "Makes a share link for one dream (FR-74-14). Ask the user first.", create,
                                List.of("dream"), "Undo with the revoke action.", (ignored, in) -> createShare(in))))
                .build();
    }

    private Map<String, Object> createShare(JsonNode in) {
        if (!McpCatalog.scopeAllowed(ConnectorScopes.SHARING)) {
            throw McpToolException.notAllowed(NEEDS_SHARING);
        }
        Long dreamId = support.resolveDream(text(in, "dream")).id();
        PlanShareResponse share = planShares.create(support.valid(new PlanShareRequest(dreamId, null,
                optionalText(in, "message"), optionalInt(in, "expires_in_days"))));
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("id", share.id());
        answer.put("dream", share.dreamTitle());
        answer.put("link", support.frontendUrl() + "/shared/" + share.token());
        answer.put("expires_at", share.expiresAt());
        answer.put("note", "Give the link to the user. It is shown only once; revoke it with the revoke action.");
        return answer;
    }

    private McpCatalogKind progressNoteKind() {
        return McpCatalogKind.builder()
                .name("progress_note").store("PROGNOTE").label("progress note")
                .description("Progress notes logged on tasks, newest first. Add one with add_progress_note.")
                .list(query -> progressLogs.listProgressLogs())
                .build();
    }
}
