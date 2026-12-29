package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/** V112 (FR-112-30, FR-112-31, AC-112-15): a paused dream rests: nothing under it is late, asked for or listed. */
// The test changes rows behind the app, which the app itself never does, so nothing is kept (V130).
@org.springframework.test.context.TestPropertySource(properties = "spring.cache.type=none")
class PausedDreamV112FlowTests extends ArchivePlanSupport {

    @Test
    void workUnderAPausedDreamIsNotLate() throws Exception {
        Plan plan = plan(register("rest"));
        jdbc.update("update task_items set due_date = ? where id = ?", TODAY.minusDays(3), plan.tasks().get(0));
        jdbc.update("update vision_steps set target_date = null where id = ?", plan.steps().get(1));
        assertThat(today(plan).get("late")).hasSize(1);
        assertThat(today(plan).get("undatedStepCount").asInt()).isEqualTo(1);
        assertThat(dashboard(plan).get("overdueTasks").asInt()).isEqualTo(1);

        jdbc.update("update dreams set status = 'PAUSED' where id = ?", plan.dream());

        JsonNode resting = today(plan);
        assertThat(resting.get("late")).isEmpty();
        assertThat(resting.get("items")).isEmpty();
        assertThat(resting.get("undatedStepCount").asInt()).isZero();
        assertThat(resting.get("pausedDreamCount").asInt()).isEqualTo(1);
        // The dashboard answer is cached until the next write through the app.
        jdbc.update("update dreams set status = 'ACTIVE' where id = ?", plan.dream());
        assertThat(today(plan).get("late")).hasSize(1);
    }

    @Test
    void theDashboardAndTheReportSkipAPausedDream() throws Exception {
        Plan plan = plan(register("counts"));
        jdbc.update("update task_items set due_date = ? where id = ?", TODAY.minusDays(3), plan.tasks().get(0));
        jdbc.update("update dreams set status = 'PAUSED' where id = ?", plan.dream());

        assertThat(dashboard(plan).get("overdueTasks").asInt()).isZero();
        JsonNode report = read(send(get("/api/reports/management"), plan.user(), null));
        assertThat(report.get("headline").get("overdueTasks").asInt()).isZero();
    }

    private JsonNode today(Plan plan) throws Exception {
        return json(plan.user(), "/api/daily-plan?date=" + TODAY);
    }

    private JsonNode dashboard(Plan plan) throws Exception {
        return json(plan.user(), "/api/dashboard");
    }
}
