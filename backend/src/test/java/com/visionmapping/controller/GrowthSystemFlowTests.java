package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture.Branch;
import com.visionmapping.support.PlanFixture;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V66 end-to-end (BRD 66 in docs/BRD Sprint 2/BRD_VMS_v70.md): the Daily Log, the verse library,
 * today's top 3 scores, the two assessments and chain plans, the private logs,
 * the passion check, the weekly and monthly summaries, the dashboard, the
 * guided setup, the current dream, goal life areas, backup paths and module
 * action steps. Every user's time zone is set to UTC first so "today" is known.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GrowthSystemFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void dailyLogDayBecomesCompleteAndStartsAStreak() throws Exception {
        String token = user("daily");
        LocalDate today = today();
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        send(put("/api/dreams/" + branch.dreamId() + "/current"), token, null).andExpect(status().isOk())
                .andExpect(jsonPath("$.current").value(true));
        send(put("/api/steps/" + branch.stepId() + "/path"), token,
                Map.of("backupPath", "Ask a friend", "switchTrigger", "No answer in a week",
                        "activePath", "MAIN", "plannedWeek", today.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plannedWeek").value(monday(today).toString()));

        JsonNode empty = read(send(get("/api/daily-log"), token, null).andExpect(status().isOk()));
        assertThat(empty.get("chapter").asInt()).isEqualTo(today.getDayOfMonth());
        assertThat(empty.get("chapterText").size()).isPositive();
        assertThat(empty.get("complete").asBoolean()).isFalse();
        assertThat(empty.get("timeZoneSaved").asBoolean()).isTrue();
        assertThat(empty.get("suggestedStep").get("id").asLong()).isEqualTo(branch.stepId());
        assertThat(empty.get("currentDreamId").asLong()).isEqualTo(branch.dreamId());

        send(post("/api/verses"), token, Map.of("reference", "Proverbs " + today.getDayOfMonth() + ":1",
                "ownWords", "Plan before acting", "visionAreaId", branch.areaId(), "ofTheDay", true))
                .andExpect(status().isCreated());
        send(put("/api/daily-log/" + today), token, Map.of("readDone", true, "actionText", "Plan the morning",
                "topStepId", branch.stepId(), "minutes", 30, "addRoutineSeconds", 120))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.planned").value(true))
                .andExpect(jsonPath("$.complete").value(false));
        send(put("/api/daily-log/" + today), token, Map.of("stepDone", true, "applied", "YES", "lesson", " Small steps ",
                "addRoutineSeconds", 30))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.complete").value(true))
                .andExpect(jsonPath("$.streak").value(1))
                .andExpect(jsonPath("$.entry.stepDone").value(true))
                .andExpect(jsonPath("$.entry.lesson").value("Small steps"))
                .andExpect(jsonPath("$.entry.routineSeconds").value(150))
                .andExpect(jsonPath("$.entry.topStep.status").value("COMPLETED"));
        // Marking it done again keeps it done; un-ticking and clearing work too.
        send(put("/api/daily-log/" + today), token, Map.of("stepDone", true)).andExpect(status().isOk());
        send(put("/api/daily-log/" + today), token, Map.of("stepDone", false, "actionText", "  "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entry.stepDone").value(false))
                .andExpect(jsonPath("$.planned").value(false));
        send(put("/api/daily-log/" + today), token, Map.of("topStepId", 0, "actionText", "Again"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entry.topStep").doesNotExist());
        send(put("/api/daily-log/" + today), token, Map.of("stepDone", true)).andExpect(status().isBadRequest());

        send(get("/api/daily-log").param("date", today.plusDays(1).toString()), token, null)
                .andExpect(status().isBadRequest());
        send(put("/api/daily-log/" + today.minusDays(1)), token, Map.of("readDone", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));
        send(put("/api/daily-log/time-zone"), token, Map.of("timeZone", "Mars/Olympus")).andExpect(status().isBadRequest());
        // A saved zone is kept: the browser does not change it.
        send(put("/api/daily-log/time-zone"), token, Map.of("timeZone", "Asia/Phnom_Penh"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeZone").value("UTC"));
    }

    @Test
    void verseLibrarySearchesFiltersEditsAndArchives() throws Exception {
        String token = user("verses");
        String stranger = user("verses-other");
        LocalDate today = today();
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        long first = id(send(post("/api/verses"), token, Map.of("reference", "Proverbs 3:5", "ownWords", "Trust and lean",
                "visionAreaId", branch.areaId(), "whyMatters", "Calm", "ofTheDay", true)).andExpect(status().isCreated()));
        // A second verse of the day for the same date is kept in the library only.
        send(post("/api/verses"), token, Map.of("reference", "Proverbs 16:3", "ownWords", "Commit your work",
                "ofTheDay", true, "verseDate", today.toString()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ofTheDay").value(false));

        send(get("/api/verses"), token, null).andExpect(jsonPath("$.length()").value(2));
        send(get("/api/verses").param("q", "commit"), token, null).andExpect(jsonPath("$.length()").value(1));
        send(get("/api/verses").param("q", "3:5"), token, null).andExpect(jsonPath("$.length()").value(1));
        send(get("/api/verses").param("visionAreaId", String.valueOf(branch.areaId())), token, null)
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].visionAreaName").isNotEmpty());
        send(get("/api/verses"), stranger, null).andExpect(jsonPath("$.length()").value(0));

        send(put("/api/verses/" + first), token, Map.of("reference", "Proverbs 3:6", "ownWords", "Straight paths",
                "ofTheDay", true, "verseDate", today.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reference").value("Proverbs 3:6"))
                .andExpect(jsonPath("$.visionAreaId").doesNotExist());
        send(put("/api/verses/" + first), stranger, Map.of("reference", "x", "ownWords", "y", "ofTheDay", false))
                .andExpect(status().isNotFound());
        send(delete("/api/verses/" + first), token, null).andExpect(status().isNoContent());
        send(get("/api/verses"), token, null).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void topThreeScoresFeedTaskDiligence() throws Exception {
        String token = user("top3");
        LocalDate today = today();
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        long otherStep = PlanFixture.step(mockMvc, objectMapper, token);
        send(put("/api/daily-plan/" + today + "/focus"), token, Map.of("items", List.of(
                Map.of("kind", "STEP", "id", branch.stepId()), Map.of("kind", "STEP", "id", otherStep))))
                .andExpect(status().is2xxSuccessful());

        send(get("/api/daily-log/top-three"), token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.taskDiligencePercent").doesNotExist());
        send(put("/api/daily-log/top-three/" + today + "/score"), token,
                Map.of("kind", "STEP", "itemId", branch.stepId(), "rightThing", true, "quality", 4, "finished", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rightThingCount").value(1))
                .andExpect(jsonPath("$.rightThingFinished").value(1))
                .andExpect(jsonPath("$.taskDiligencePercent").value(100));
        send(put("/api/daily-log/top-three/" + today + "/score"), token,
                Map.of("kind", "STEP", "itemId", otherStep, "rightThing", true, "finished", false))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.taskDiligencePercent").value(50));
        send(put("/api/daily-log/top-three/" + today + "/score"), token,
                Map.of("kind", "TASK", "itemId", otherStep, "rightThing", true))
                .andExpect(status().isNotFound());

        // Re-saving the same focus keeps the scores (TodayInMotion.saveFocus).
        send(put("/api/daily-plan/" + today + "/focus"), token, Map.of("items", List.of(
                Map.of("kind", "STEP", "id", branch.stepId())))).andExpect(status().is2xxSuccessful());
        send(get("/api/daily-log/top-three").param("date", today.toString()), token, null)
                .andExpect(jsonPath("$.items[0].quality").value(4))
                .andExpect(jsonPath("$.items[0].finished").value(true));

        JsonNode weekly = read(send(get("/api/growth/weekly"), token, null).andExpect(status().isOk()));
        assertThat(weekly.get("engines").get("productivity").asBoolean()).isTrue();
    }

    @Test
    void assessmentsKeepHistoryAndWaitForTheirRetake() throws Exception {
        String token = user("assess");
        send(get("/api/growth/profile-assessments"), token, null)
                .andExpect(jsonPath("$.canTake").value(true))
                .andExpect(jsonPath("$.takes.length()").value(0));
        send(post("/api/growth/profile-assessments"), token, Map.of("answers", Collections.nCopies(10, 5)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.takes[0].total").value(50))
                .andExpect(jsonPath("$.takes[0].band").value("ACHIEVER"))
                .andExpect(jsonPath("$.canTake").value(false));
        send(post("/api/growth/profile-assessments"), token, Map.of("answers", Collections.nCopies(10, 3)))
                .andExpect(status().isBadRequest());
        send(post("/api/growth/profile-assessments"), token, Map.of("answers", Collections.nCopies(9, 3)))
                .andExpect(status().isBadRequest());

        send(get("/api/growth/chain-full-checks"), token, null).andExpect(jsonPath("$.canTake").value(true));
        List<Integer> answers = new ArrayList<>(Collections.nCopies(18, 8));
        // Fear (chain 2) and priorities (chain 4) tie on the highest score; the lower number wins.
        answers.set(3, 10);
        answers.set(4, 10);
        answers.set(5, 10);
        answers.set(9, 10);
        answers.set(10, 10);
        answers.set(11, 10);
        send(post("/api/growth/chain-full-checks"), token, Map.of("answers", answers))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.takes[0].focusChain").value("fearScore"))
                .andExpect(jsonPath("$.takes[0].scores[1].score").value(10))
                .andExpect(jsonPath("$.canTake").value(false));
        send(post("/api/growth/chain-full-checks"), token, Map.of("answers", answers)).andExpect(status().isBadRequest());

        JsonNode plans = read(send(get("/api/growth/chain-plans"), token, null).andExpect(status().isOk()));
        assertThat(plans.size()).isEqualTo(6);
        assertThat(plans.get(0).get("chainKey").asString()).isEqualTo("fearScore");
        assertThat(plans.get(0).get("focus").asBoolean()).isTrue();
        send(put("/api/growth/chain-plans/fearScore"), token, Map.of("limitingBelief", "I will fail in public",
                "counterStatement", "Small public tries teach me", "weekAction", "Share one draft", "status", "IN_PROGRESS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].limitingBelief").value("I will fail in public"))
                .andExpect(jsonPath("$[0].status").value("IN_PROGRESS"));
        send(put("/api/growth/chain-plans/fearScore"), token, Map.of("limitingBelief", " ", "status", "DONE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("DONE"));
        send(put("/api/growth/chain-plans/luckScore"), token, Map.of("status", "DONE")).andExpect(status().isNotFound());

        JsonNode setup = read(send(get("/api/growth/setup"), token, null).andExpect(status().isOk()));
        assertThat(setup.get("items").get(0).get("done").asBoolean()).isTrue();
        assertThat(setup.get("items").get(1).get("done").asBoolean()).isTrue();
        assertThat(setup.get("items").get(2).get("done").asBoolean()).isFalse();
        assertThat(setup.get("items").get(3).get("link").asString()).isEqualTo("/dreams");

        JsonNode monthly = read(send(get("/api/growth/monthly"), token, null).andExpect(status().isOk()));
        assertThat(monthly.get("profileRetakeOn").asString()).isNotBlank();
    }

    @Test
    void privateLogsSaveEditArchiveAndStayPrivate() throws Exception {
        String token = user("logs");
        String stranger = user("logs-other");
        LocalDate today = today();
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);

        long gap = id(send(post("/api/growth/goal-gaps"), token, Map.of("goalId", branch.goalId(), "gapType", "SKILL",
                "description", "Statistics")).andExpect(status().isCreated()));
        send(get("/api/growth/goal-gaps").param("goalId", String.valueOf(branch.goalId())), token, null)
                .andExpect(jsonPath("$[0].sourceNeeded").value(true));
        send(put("/api/growth/goal-gaps/" + gap), token, Map.of("goalId", branch.goalId(), "gapType", "RESOURCE",
                "description", "A laptop", "source", "Library loan"))
                .andExpect(jsonPath("$.sourceNeeded").value(false));
        send(get("/api/growth/goal-gaps"), stranger, null).andExpect(jsonPath("$.length()").value(0));
        send(delete("/api/growth/goal-gaps/" + gap), stranger, null).andExpect(status().isNotFound());
        send(delete("/api/growth/goal-gaps/" + gap), token, null).andExpect(status().isNoContent());
        send(get("/api/growth/goal-gaps"), token, null).andExpect(jsonPath("$.length()").value(0));

        Map<String, Object> setback = new HashMap<>(Map.of("goalId", branch.goalId(), "entryDate", today.toString(),
                "whatHappened", "The pitch was turned down", "status", "COMPLETE"));
        send(post("/api/growth/setbacks"), token, setback).andExpect(status().isBadRequest());
        setback.put("status", "OPEN");
        long attempt = id(send(post("/api/growth/setbacks"), token, setback).andExpect(status().isCreated()));
        setback.putAll(Map.of("lesson", "Lead with the benefit", "nextTry", "Pitch again next month", "status", "COMPLETE"));
        send(put("/api/growth/setbacks/" + attempt), token, setback)
                .andExpect(jsonPath("$.status").value("COMPLETE"))
                .andExpect(jsonPath("$.goalTitle").value("Fixture goal"));
        send(get("/api/growth/setbacks"), token, null).andExpect(jsonPath("$.length()").value(1));
        send(delete("/api/growth/setbacks/" + attempt), token, null).andExpect(status().isNoContent());

        long criticism = id(send(post("/api/growth/criticism-entries"), token, Map.of("source", "Mentor",
                "whatSaid", "Too long", "usefulPart", "Cut the intro")).andExpect(status().isCreated()));
        send(put("/api/growth/criticism-entries/" + criticism), token, Map.of("entryDate", today.toString(), "source", "Mentor",
                "whatSaid", "Too long", "changePlanned", "One page")).andExpect(jsonPath("$.changePlanned").value("One page"));
        send(get("/api/growth/criticism-entries"), token, null).andExpect(jsonPath("$.length()").value(1));
        send(get("/api/growth/criticism-entries"), stranger, null).andExpect(jsonPath("$.length()").value(0));
        send(delete("/api/growth/criticism-entries/" + criticism), token, null).andExpect(status().isNoContent());

        long character = id(send(post("/api/growth/character-entries"), token, Map.of("quality", "Honesty",
                "situation", "A billing error in my favour", "whatIDid", "Reported it")).andExpect(status().isCreated()));
        send(put("/api/growth/character-entries/" + character), token, Map.of("quality", "Honesty",
                "situation", "A billing error", "result", "Trust")).andExpect(jsonPath("$.result").value("Trust"));
        send(get("/api/growth/character-entries"), token, null).andExpect(jsonPath("$.length()").value(1));
        send(delete("/api/growth/character-entries/" + character), token, null).andExpect(status().isNoContent());

        Map<String, Object> relationship = new HashMap<>(Map.of("person", "My brother", "whatHappened", "We argued",
                "listenedFirst", true, "status", "OPEN"));
        long rel = id(send(post("/api/growth/relationship-entries"), token, relationship).andExpect(status().isCreated()));
        JsonNode weekly = read(send(get("/api/growth/weekly").param("weekStart", today.toString()), token, null));
        assertThat(weekly.get("openConflicts").asInt()).isEqualTo(1);
        relationship.putAll(Map.of("admittedPart", true, "status", "RESOLVED"));
        send(put("/api/growth/relationship-entries/" + rel), token, relationship)
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.admittedPart").value(true));
        send(get("/api/growth/relationship-entries"), token, null).andExpect(jsonPath("$.length()").value(1));
        send(put("/api/growth/relationship-entries/" + rel), stranger, relationship).andExpect(status().isNotFound());
        send(delete("/api/growth/relationship-entries/" + rel), token, null).andExpect(status().isNoContent());
    }

    @Test
    void passionCheckIsOnePerWeekAndTwoLowWeeksPromptARevisit() throws Exception {
        String token = user("passion");
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        send(put("/api/dreams/" + branch.dreamId() + "/current"), token, null).andExpect(status().isOk());
        send(get("/api/growth/passion-checks"), token, null)
                .andExpect(jsonPath("$.thisWeek").doesNotExist())
                .andExpect(jsonPath("$.currentDreamId").value(branch.dreamId()))
                .andExpect(jsonPath("$.revisitPrompt").value(false));
        send(put("/api/growth/passion-checks"), token, Map.of("energy", 2, "whyMatters", "Still matters"))
                .andExpect(jsonPath("$.thisWeek.energy").value(2));
        send(put("/api/growth/passion-checks"), token, Map.of("energy", 1))
                .andExpect(jsonPath("$.thisWeek.energy").value(1))
                .andExpect(jsonPath("$.history.length()").value(1))
                .andExpect(jsonPath("$.revisitPrompt").value(false));
        send(put("/api/growth/passion-checks"), token, Map.of("energy", 6)).andExpect(status().isBadRequest());
    }

    @Test
    void weeklyReviewFieldsWaitForTheWeekEndAndCheckTheVerseOwner() throws Exception {
        String token = user("review");
        String stranger = user("review-other");
        LocalDate today = today();
        LocalDate thisWeek = monday(today);
        LocalDate lastWeek = thisWeek.minusWeeks(1);
        long verse = id(send(post("/api/verses"), token, Map.of("reference", "Proverbs 21:5", "ownWords", "Plans of the diligent",
                "ofTheDay", false, "verseDate", lastWeek.plusDays(2).toString())).andExpect(status().isCreated()));
        long strangerVerse = id(send(post("/api/verses"), stranger, Map.of("reference", "Proverbs 1:1", "ownWords", "x",
                "ofTheDay", false)).andExpect(status().isCreated()));

        Map<String, Object> review = new HashMap<>(Map.of("reviewType", "WEEKLY",
                "reviewDate", LocalDateTime.now(ZoneOffset.UTC).withNano(0).toString(), "summary", "A good week",
                "weekStart", lastWeek.toString(), "topVerseId", verse, "nextWeekFocus", "Finish the draft"));
        long reviewId = id(send(post("/api/reviews"), token, review).andExpect(status().isCreated())
                .andExpect(jsonPath("$.topVerseId").value(verse))
                .andExpect(jsonPath("$.nextWeekFocus").value("Finish the draft")));
        review.put("topVerseId", strangerVerse);
        send(put("/api/reviews/" + reviewId), token, review).andExpect(status().isNotFound());
        review.putAll(Map.of("topVerseId", 0, "nextWeekFocus", " "));
        send(put("/api/reviews/" + reviewId), token, review)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.topVerseId").doesNotExist())
                .andExpect(jsonPath("$.nextWeekFocus").doesNotExist());

        // A week still running opens its verse and focus only on its Sunday.
        if (!today.isAfter(thisWeek.plusDays(5))) {
            review.putAll(Map.of("weekStart", thisWeek.toString(), "nextWeekFocus", "Too early"));
            send(post("/api/reviews"), token, review).andExpect(status().isBadRequest());
        }

        JsonNode weekly = read(send(get("/api/growth/weekly").param("weekStart", lastWeek.plusDays(3).toString()), token, null));
        assertThat(weekly.get("weekStart").asString()).isEqualTo(lastWeek.toString());
        assertThat(weekly.get("sundayOpen").asBoolean()).isTrue();
        assertThat(weekly.get("versesSaved").asInt()).isEqualTo(1);
        send(get("/api/growth/monthly").param("month", "2026-13"), token, null).andExpect(status().isBadRequest());
        JsonNode monthly = read(send(get("/api/growth/monthly").param("month", lastWeek.plusDays(2).toString().substring(0, 7)),
                token, null).andExpect(status().isOk()));
        assertThat(monthly.get("versesByLifeArea").get(0).get("count").asInt()).isEqualTo(1);
    }

    @Test
    void currentDreamLaunchStageDashboardAndExport() throws Exception {
        String token = user("dash");
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        JsonNode empty = read(send(get("/api/growth/dashboard"), token, null).andExpect(status().isOk()));
        // The fixture's active dream became current on create, as the user had none.
        assertThat(empty.get("currentDreamId").asLong()).isEqualTo(branch.dreamId());
        assertThat(empty.get("launchStage").get("stage").asString()).isEqualTo("LAUNCH_PAD");
        assertThat(empty.get("weeks").size()).isEqualTo(12);
        assertThat(empty.get("thisWeek").get("stepsWithoutBackup").size()).isEqualTo(1);

        long secondDream = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/dreams", Map.of(
                "visionAreaId", branch.areaId(), "title", "Second dream", "description", "d", "whyImportant", "w", "successDefinition", "s",
                "dreamType", "LONG_TERM", "priority", "HIGH", "status", "ACTIVE", "scheduleMode", "BOTTOM_UP",
                "targetDate", today().plusMonths(6).toString()));
        send(get("/api/dreams/" + secondDream), token, null).andExpect(jsonPath("$.current").value(false));
        long idea = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/dreams", Map.of(
                "visionAreaId", branch.areaId(), "title", "Idea only", "description", "d", "successDefinition", "s", "dreamType", "LONG_TERM",
                "priority", "LOW", "status", "IDEA", "scheduleMode", "BOTTOM_UP", "targetDate", today().plusMonths(9).toString()));
        send(put("/api/dreams/" + idea + "/current"), token, null).andExpect(status().isBadRequest());
        send(put("/api/dreams/" + secondDream + "/current"), token, null).andExpect(status().isOk());
        send(get("/api/dreams/" + branch.dreamId()), token, null).andExpect(jsonPath("$.current").value(false));
        send(put("/api/dreams/" + branch.dreamId() + "/current"), token, null).andExpect(status().isOk());

        // A goal takes its dream's life area; 0 clears it.
        send(get("/api/goals/" + branch.goalId()), token, null).andExpect(jsonPath("$.visionAreaId").value(branch.areaId()));

        send(put("/api/steps/" + branch.stepId() + "/path"), token, Map.of("activePath", "BACKUP"))
                .andExpect(status().isBadRequest());
        send(put("/api/steps/" + branch.stepId() + "/path"), token, Map.of("plannedWeek", "2026-02-30"))
                .andExpect(status().isBadRequest());
        send(put("/api/steps/" + branch.stepId() + "/path"), token, Map.of("backupPath", "Hire help", "activePath", "BACKUP"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activePath").value("BACKUP"));
        send(put("/api/steps/" + branch.stepId() + "/path"), token, Map.of("plannedWeek", "", "switchTrigger", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plannedWeek").doesNotExist());
        send(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch("/api/steps/" + branch.stepId() + "/status"), token, Map.of("status", "COMPLETED")).andExpect(status().isOk());

        long partner = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/partners", Map.of("name", "Dr. Lee",
                "supportType", "MENTOR", "status", "IN_TALKS", "brings", "Statistics", "iOffer", "Data cleaning"));
        send(get("/api/partners/" + partner), token, null)
                .andExpect(jsonPath("$.stage").value("IN_TALKS"))
                .andExpect(jsonPath("$.brings").value("Statistics"))
                .andExpect(jsonPath("$.iOffer").value("Data cleaning"));
        PlanFixture.createdId(mockMvc, objectMapper, token, "/api/communication-messages", Map.of("partnerId", partner,
                "subject", "Hello", "status", "DRAFT", "theirLoss", "A missed paper", "myProof", "Two papers", "result", "A draft"));
        send(post("/api/growth/goal-gaps"), token, Map.of("goalId", branch.goalId(), "gapType", "SKILL", "description", "R"))
                .andExpect(status().isCreated());
        // Module 4 opens first; ticking its action step completes it, and module 1 stays locked until then.
        send(put("/api/modules/1/action-step"), token, null).andExpect(status().isBadRequest());
        send(put("/api/modules/4/action-step"), token, null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.actionDoneAt").isNotEmpty());
        send(put("/api/modules/4/action-step"), token, null).andExpect(status().isOk());
        send(put("/api/modules/1/action-step"), token, null).andExpect(status().isOk());

        JsonNode dashboard = read(send(get("/api/growth/dashboard"), token, null).andExpect(status().isOk()));
        assertThat(dashboard.get("thisWeek").get("requests").asInt()).isEqualTo(1);
        assertThat(dashboard.get("thisWeek").get("gapsWithoutSource").size()).isEqualTo(1);
        assertThat(dashboard.get("mentoring").get(0).get("value").asInt()).isEqualTo(2);

        JsonNode setup = read(send(get("/api/growth/setup"), token, null));
        assertThat(setup.get("items").get(2).get("done").asBoolean()).isTrue();
        assertThat(setup.get("items").get(3).get("done").asBoolean()).isTrue();
        assertThat(setup.get("items").get(4).get("done").asBoolean()).isTrue();
        // V113 (FR-113-06): with a current dream, goals and steps open the plan builder at their stage.
        assertThat(setup.get("items").get(3).get("link").asString()).matches("/dreams/\\d+/build\\?stage=GOALS");
        assertThat(setup.get("items").get(4).get("link").asString()).matches("/dreams/\\d+/build\\?stage=STEPS");

        JsonNode export = read(send(get("/api/account/export"), token, null).andExpect(status().isOk()));
        assertThat(export.get("growth").get("goalGaps").size()).isEqualTo(1);
    }

    @Test
    void allRecordsDownloadAsCsvZipPdfAndExcelSheets() throws Exception {
        String token = user("files");
        send(post("/api/verses"), token, Map.of("reference", "Proverbs 10:4", "ownWords", "=Diligent hands", "ofTheDay", true))
                .andExpect(status().isCreated());
        send(post("/api/growth/criticism-entries"), token, Map.of("source", "Coach", "whatSaid", "Say \"no\" more"))
                .andExpect(status().isCreated());

        byte[] zip = send(get("/api/account-files/csv"), token, null).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        Map<String, String> files = new HashMap<>();
        try (java.util.zip.ZipInputStream entries = new java.util.zip.ZipInputStream(new java.io.ByteArrayInputStream(zip))) {
            for (java.util.zip.ZipEntry entry = entries.getNextEntry(); entry != null; entry = entries.getNextEntry()) {
                files.put(entry.getName(), new String(entries.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8));
            }
        }
        assertThat(files).containsKeys("account.csv", "dreams.csv", "growth.verses.csv", "growth.criticismEntries.csv");
        assertThat(files.get("growth.verses.csv")).contains("\"'=Diligent hands\"");
        assertThat(files.get("growth.criticismEntries.csv")).contains("\"Say \"\"no\"\" more\"");

        byte[] pdf = send(get("/api/account-files/pdf"), token, null).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(pdf, 0, 5, java.nio.charset.StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

        byte[] workbook = send(post("/api/excel/export"), token, null).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        try (org.apache.poi.ss.usermodel.Workbook book = new org.apache.poi.xssf.usermodel.XSSFWorkbook(new java.io.ByteArrayInputStream(workbook))) {
            assertThat(book.getSheet("Verses").getRow(1).getCell(1).getStringCellValue()).isEqualTo("Proverbs 10:4");
            assertThat(book.getSheet("Criticism Log").getPhysicalNumberOfRows()).isEqualTo(2);
            assertThat(book.getSheet("Daily Log")).isNotNull();
            assertThat(book.getSheet("Passion Checks")).isNotNull();
        }
    }

    private String user(String prefix) throws Exception {
        String token = objectMapper.readTree(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V66 User",
                                "email", "v66-" + prefix + "-" + System.nanoTime() + "@example.com",
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
        send(put("/api/daily-log/time-zone"), token, Map.of("timeZone", "UTC")).andExpect(status().isOk());
        return token;
    }

    private static LocalDate today() {
        return LocalDate.now(ZoneOffset.UTC);
    }

    private static LocalDate monday(LocalDate date) {
        return date.minusDays(date.getDayOfWeek().getValue() - 1L);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        request.header("Authorization", "Bearer " + token);
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
        }
        return mockMvc.perform(request);
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private long id(ResultActions result) throws Exception {
        return read(result).get("id").asLong();
    }
}
