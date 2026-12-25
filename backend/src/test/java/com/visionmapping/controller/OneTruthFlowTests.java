package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.config.CacheConfig;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.CacheManager;
import tools.jackson.databind.JsonNode;

/**
 * V102 (FR-102-12 to FR-102-14, AC-102-08, AC-102-09): the Dashboard and the Management report say the same about late,
 * blocked, at risk and off track.
 */
class OneTruthFlowTests extends ArchivePlanSupport {

    @Autowired
    private CacheManager caches;

    @Test
    void aCalmPlanHasNoWarnings() throws Exception {
        Plan plan = plan(register("calm"));
        JsonNode signals = sameAnswer(plan.user(), "");
        assertThat(figures(signals)).isEqualTo("blocked 0, off track 0, at risk 0, critical 0");
    }

    @Test
    void aCriticalObstacleOnAStepBlocksItAndPutsTheGoalOffTrack() throws Exception {
        Plan plan = plan(register("critical-step"));
        long obstacle = obstacle(plan.user(), "relatedStepId", plan.steps().get(0), "No ethics approval", "CRITICAL");
        JsonNode signals = sameAnswer(plan.user(), "");
        assertThat(figures(signals)).isEqualTo("blocked 1, off track 1, at risk 0, critical 1");
        JsonNode step = signals.get("blockedSteps").get(0);
        assertThat(step.get("title").asString()).isEqualTo("Step 1");
        assertThat(step.get("where").asString()).isEqualTo("Hire two people");
        assertThat(step.get("reason").asString()).isEqualTo("No ethics approval");
        assertThat(signals.get("criticalObstacles").get(0).get("where").asString()).isEqualTo("Hire two people › Step 1");

        jdbc.update("update obstacles set status = 'RESOLVED' where id = ?", obstacle);
        assertThat(figures(sameAnswer(plan.user(), ""))).isEqualTo("blocked 0, off track 0, at risk 0, critical 0");
    }

    @Test
    void aCriticalObstacleOnATaskBlocksItsStepAndALesserOneIsARisk() throws Exception {
        Plan plan = plan(register("critical-task"));
        obstacle(plan.user(), "relatedStepId", plan.steps().get(0), "Little time", "HIGH");
        assertThat(figures(sameAnswer(plan.user(), ""))).isEqualTo("blocked 0, off track 0, at risk 1, critical 0");
        obstacle(plan.user(), "relatedTaskId", plan.tasks().get(4), "No budget", "CRITICAL");
        JsonNode signals = sameAnswer(plan.user(), "");
        assertThat(figures(signals)).isEqualTo("blocked 1, off track 1, at risk 0, critical 1");
        assertThat(signals.get("blockedSteps").get(0).get("title").asString()).isEqualTo("Step 2");
    }

    @Test
    void blockedAndLateTasksCountOnceEachAndOnlyInTheirOwnArea() throws Exception {
        String user = register("blocked-late");
        Plan plan = plan(user);
        Plan other = plan(user);
        jdbc.update("update task_items set status = 'BLOCKED', blocker_reason = 'Waiting for the bank' where id = ?", plan.tasks().get(0));
        jdbc.update("update task_items set due_date = ? where id = ?", TODAY.minusDays(3), plan.tasks().get(1));
        jdbc.update("update task_items set due_date = ? where id = ?", TODAY.minusDays(3), other.tasks().get(1));
        JsonNode signals = sameAnswer(user, "");
        assertThat(figures(signals)).isEqualTo("blocked 1, off track 1, at risk 1, critical 0");
        assertThat(signals.get("blockedTasks").get(0).get("reason").asString()).isEqualTo("Waiting for the bank");
        assertThat(figures(sameAnswer(user, "?visionAreaId=" + other.area()))).isEqualTo("blocked 0, off track 0, at risk 1, critical 0");

        archive(user, plan.goalPath());
        assertThat(figures(sameAnswer(user, ""))).isEqualTo("blocked 0, off track 0, at risk 1, critical 0");
    }

    @Test
    void hiddenTroubleStillCountsButIsNotNamed() throws Exception {
        Plan plan = plan(register("hidden-critical"));
        String user = plan.user();
        jdbc.update("update task_items set status = 'BLOCKED' where id = ?", plan.tasks().get(0));
        obstacle(user, "relatedTaskId", plan.tasks().get(4), "No budget", "CRITICAL");
        jdbc.update("update task_items set hidden = true where id in (?, ?)", plan.tasks().get(0), plan.tasks().get(4));
        JsonNode signals = sameAnswer(user, "");
        // The step of the second task is in view, but the obstacle on the hidden task is not named.
        assertThat(signals.get("blocked").asLong()).isEqualTo(2);
        assertThat(signals.get("goalsOffTrack").asLong()).isEqualTo(1);
        assertThat(signals.get("blockedTasks").isEmpty()).isTrue();
        assertThat(signals.get("blockedSteps").size()).isEqualTo(1);
        assertThat(signals.get("blockedSteps").get(0).get("reason").isNull()).isTrue();
        assertThat(signals.get("criticalObstacles").isEmpty()).isTrue();
        assertThat(signals.get("hiddenCriticalObstacles").asLong()).isEqualTo(1);
        assertThat(signals.toString()).doesNotContain("No budget");

        jdbc.update("update vision_steps set hidden = true where id = ?", plan.steps().get(1));
        signals = sameAnswer(user, "");
        assertThat(signals.get("blocked").asLong()).isEqualTo(2);
        assertThat(signals.get("blockedSteps").isEmpty()).isTrue();
    }

    @Test
    void nobodyElseIsCounted() throws Exception {
        Plan plan = plan(register("mine"));
        obstacle(plan.user(), "relatedStepId", plan.steps().get(0), "Mine", "CRITICAL");
        Plan stranger = plan(register("stranger"));
        assertThat(figures(sameAnswer(stranger.user(), ""))).isEqualTo("blocked 0, off track 0, at risk 0, critical 0");
    }

    /** The Dashboard's signals, after comparing each of them with the report of the same scope. */
    private JsonNode sameAnswer(String user, String scope) throws Exception {
        // Some rows are changed in the database here, which no service call tells the cache.
        Objects.requireNonNull(caches.getCache(CacheConfig.DASHBOARD_CACHE)).clear();
        JsonNode dashboard = json(user, "/api/dashboard" + scope);
        JsonNode signals = dashboard.get("signals");
        JsonNode headline = json(user, "/api/v1/reports/management" + scope.replace("visionAreaId", "areaId")).get("headline");
        assertThat(dashboard.get("overdueTasks").asLong()).as("late").isEqualTo(headline.get("overdueTasks").asLong());
        assertThat(signals.get("blocked").asLong()).as("blocked")
                .isEqualTo(headline.get("blockedTasks").asLong() + headline.get("blockedSteps").asLong());
        assertThat(signals.get("goalsOffTrack").asLong()).as("off track").isEqualTo(headline.get("goalsByHealth").get("RED").asLong());
        assertThat(signals.get("goalsAtRisk").asLong()).as("at risk").isEqualTo(headline.get("goalsByHealth").get("AMBER").asLong());
        return signals;
    }

    /** The figures of a plan without hidden records, where the lists hold all that is counted. */
    private static String figures(JsonNode signals) {
        assertThat(signals.get("blocked").asLong()).as("listed").isEqualTo((long) signals.get("blockedTasks").size() + signals.get("blockedSteps").size());
        assertThat(signals.get("hiddenCriticalObstacles").asLong()).isZero();
        return "blocked " + signals.get("blocked").asLong() + ", off track " + signals.get("goalsOffTrack").asLong()
                + ", at risk " + signals.get("goalsAtRisk").asLong() + ", critical " + signals.get("criticalObstacles").size();
    }

    private long obstacle(String user, String anchor, long id, String title, String severity) throws Exception {
        Map<String, Object> body = new HashMap<>(Map.of("title", title, "description", "d", "obstacleType", "DECISION",
                "severity", severity, "status", "OPEN"));
        body.put(anchor, id);
        return read(send(post("/api/obstacles"), user, body).andExpect(status().isCreated())).get("id").asLong();
    }
}
