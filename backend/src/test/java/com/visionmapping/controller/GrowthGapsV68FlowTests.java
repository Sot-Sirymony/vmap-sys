package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.reminder.ReminderRunner;
import com.visionmapping.service.mail.ReminderMail;
import com.visionmapping.service.mail.ReminderMailer;
import com.visionmapping.support.PlanFixture.Branch;
import com.visionmapping.support.PlanFixture;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * V68 end-to-end (BRD 68 in docs/BRD Sprint 2/BRD_VMS_v70.md, 68.0.1): the action step note,
 * planned weeks and This week's plan, Tasks done %, partner stage history,
 * one gap source, closing gaps, resource types, the plan-your-week reminder
 * and the Mentoring figures on Growth metrics. Every user is on UTC.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GrowthGapsV68FlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private ReminderRunner reminderRunner;

    @MockitoBean
    private ReminderMailer reminderMailer;

    @Test
    void anActionStepNoteIsSavedEditedAndKeptToItsLimit() throws Exception {
        String email = "v68-note-" + System.nanoTime() + "@example.com";
        String token = register(email);
        // Opening a module notes the first open once (BR-68-9). Module 4 is the first in order.
        send(get("/api/modules/4"), token, null).andExpect(status().isOk());
        send(get("/api/modules/4"), token, null).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("select count(*) from module_opens where user_id = ?", Integer.class, userId(email))).isOne();
        // AC-68-01: tick with a note; the module is done and the next one opens.
        send(get("/api/modules/1"), token, null).andExpect(status().isBadRequest());
        send(put("/api/modules/4/action-step"), token, Map.of("note", "  Called two people "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.actionNote").value("Called two people"))
                .andExpect(jsonPath("$.status").value("COMPLETED"));
        send(get("/api/modules/1"), token, null).andExpect(status().isOk());
        String doneAt = read(send(get("/api/modules/4"), token, null)).get("actionDoneAt").asString();
        // AC-68-02: Edit note keeps the done date.
        send(put("/api/modules/4/action-step"), token, Map.of("note", "Called three people"))
                .andExpect(jsonPath("$.actionNote").value("Called three people"))
                .andExpect(jsonPath("$.actionDoneAt").value(doneAt));
        send(put("/api/modules/4/action-step"), token, Map.of("note", "x".repeat(1001)))
                .andExpect(status().isBadRequest());
        // No body still works, as in V66, and leaves no note.
        send(put("/api/modules/1/action-step"), token, null).andExpect(status().isOk()).andExpect(jsonPath("$.actionNote").doesNotExist());
        // GM-NFR-04: the note is in the account export.
        assertThat(send(get("/api/account/export"), token, null).andReturn().getResponse().getContentAsString())
                .contains("Called three people");
    }

    @Test
    void tasksArePlannedIntoWeeksAndThisWeeksPlanListsThem() throws Exception {
        String token = user("week");
        String stranger = user("week-other");
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        LocalDate monday = today().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate thursday = monday.plusDays(3);
        // AC-68-04, BR-68-1: any day is stored as its Monday.
        long planned = task(token, branch.stepId(), "Planned on Thursday", monday.plusWeeks(3), Map.of("plannedWeek", thursday.toString()));
        send(get("/api/tasks/" + planned), token, null).andExpect(jsonPath("$.plannedWeek").value(monday.toString()));
        // AC-68-07: no planned week and due this week: listed By due date.
        long dueThisWeek = task(token, branch.stepId(), "Due this week", monday.plusDays(2), Map.of());
        // AC-68-08: planned for next week but due this week: next week only.
        long nextWeek = task(token, branch.stepId(), "Planned next week", monday.plusDays(1), Map.of("plannedWeek", monday.plusWeeks(1).toString()));
        // An archived task is left out.
        long archived = task(token, branch.stepId(), "Archived", monday.plusDays(1), Map.of());
        send(delete("/api/tasks/" + archived), token, null).andExpect(status().isNoContent());

        JsonNode week = read(send(get("/api/tasks/week-plan"), token, null).andExpect(status().isOk()));
        assertThat(week.get("weekStart").asString()).isEqualTo(monday.toString());
        assertThat(week.get("thisWeek").asString()).isEqualTo(monday.toString());
        Map<Long, String> reasons = reasons(week);
        assertThat(reasons).containsOnlyKeys(planned, dueThisWeek);
        assertThat(reasons.get(planned)).isEqualTo("PLANNED");
        assertThat(reasons.get(dueThisWeek)).isEqualTo("DUE");
        assertThat(week.get("tasks").get(0).get("dreamTitle").asString()).isEqualTo("Fixture dream");
        assertThat(week.get("tasksDone").get("planned").asInt()).isEqualTo(2);
        assertThat(week.get("tasksDone").get("percent").asInt()).isZero();
        JsonNode next = read(send(get("/api/tasks/week-plan").param("weekStart", monday.plusWeeks(1).plusDays(2).toString()), token, null));
        assertThat(reasons(next)).containsEntry(nextWeek, "PLANNED").doesNotContainKey(dueThisWeek);

        // AC-68-05: the bulk action plans several tasks at once; a blank week clears them (the due date decides again).
        send(patch("/api/tasks/planned-week"), token, Map.of("taskIds", List.of(dueThisWeek, planned), "plannedWeek",
                monday.plusWeeks(1).toString())).andExpect(status().isNoContent());
        assertThat(reasons(read(send(get("/api/tasks/week-plan"), token, null)))).isEmpty();
        send(patch("/api/tasks/planned-week"), token, Map.of("taskIds", List.of(dueThisWeek), "plannedWeek", ""))
                .andExpect(status().isNoContent());
        assertThat(reasons(read(send(get("/api/tasks/week-plan"), token, null)))).containsEntry(dueThisWeek, "DUE");
        // A full PUT with no plannedWeek leaves it alone.
        send(put("/api/tasks/" + planned), token, taskBody(branch.stepId(), "Renamed", monday.plusWeeks(3), Map.of()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.plannedWeek").value(monday.plusWeeks(1).toString()));
        // Another user's task is not found, and nothing is changed.
        send(patch("/api/tasks/planned-week"), stranger, Map.of("taskIds", List.of(planned), "plannedWeek", ""))
                .andExpect(status().isNotFound());
        send(patch("/api/tasks/planned-week"), token, Map.of("taskIds", List.of(), "plannedWeek", "")).andExpect(status().isBadRequest());
        send(patch("/api/tasks/planned-week"), token, Map.of("taskIds", List.of(planned), "plannedWeek", "soon"))
                .andExpect(status().isBadRequest());

        // AC-68-09, BR-68-7: ticking the last task Completed leaves the step's status alone.
        send(patch("/api/tasks/" + dueThisWeek + "/status"), token, Map.of("status", "COMPLETED")).andExpect(status().isOk());
        send(get("/api/steps/" + branch.stepId()), token, null).andExpect(jsonPath("$.status").value("NOT_STARTED"));
        JsonNode done = read(send(get("/api/tasks/week-plan"), token, null));
        assertThat(done.get("tasksDone").get("done").asInt()).isOne();
        assertThat(done.get("tasksDone").get("percent").asInt()).isEqualTo(100);
    }

    @Test
    void tasksDonePercentReachesTheWeeklySummaryAndTheDashboard() throws Exception {
        String token = user("summary");
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        LocalDate monday = today().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        // AC-68-13, BR-68-2: nothing planned reads as no percent, never 0 %.
        JsonNode empty = read(send(get("/api/growth/weekly"), token, null).andExpect(status().isOk()));
        assertThat(empty.get("tasksPlanned").asInt()).isZero();
        assertThat(empty.get("tasksDonePercent").isNull()).isTrue();
        // AC-68-12: 10 planned, 7 done, plus 1 archived done task left out.
        List<Long> ids = new ArrayList<>();
        for (int index = 0; index < 11; index++) {
            ids.add(task(token, branch.stepId(), "Task " + index, monday.plusWeeks(2), Map.of("plannedWeek", monday.toString())));
        }
        for (int index = 0; index < 8; index++) {
            send(patch("/api/tasks/" + ids.get(index) + "/status"), token, Map.of("status", "COMPLETED")).andExpect(status().isOk());
        }
        send(delete("/api/tasks/" + ids.get(0)), token, null).andExpect(status().isNoContent());
        JsonNode summary = read(send(get("/api/growth/weekly"), token, null));
        assertThat(summary.get("tasksPlanned").asInt()).isEqualTo(10);
        assertThat(summary.get("tasksDone").asInt()).isEqualTo(7);
        assertThat(summary.get("tasksDonePercent").asInt()).isEqualTo(70);
        // AC-68-25: the Progress chart gets a Tasks done % line.
        JsonNode weeks = read(send(get("/api/growth/dashboard"), token, null)).get("weeks");
        assertThat(weeks.get(weeks.size() - 1).get("tasksDonePercent").asInt()).isEqualTo(70);
        assertThat(weeks.get(0).get("tasksDonePercent").isNull()).isTrue();
    }

    @Test
    void partnerStatusChangesAreKeptAndShownAsStageChanges() throws Exception {
        String token = user("stage");
        String stranger = user("stage-other");
        long partner = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/partners",
                Map.of("name", "Dara", "supportType", "MENTOR", "status", "TO_CONTACT"));
        // AC-68-24: no change yet.
        JsonNode none = read(send(get("/api/partners/" + partner + "/stage-history"), token, null).andExpect(status().isOk()));
        assertThat(none.get("changes").size()).isZero();
        assertThat(none.get("since").asString()).isNotBlank();
        // AC-68-16, BR-68-3: an edit with no status change writes no row.
        send(put("/api/partners/" + partner), token, Map.of("name", "Dara", "supportType", "MENTOR", "status", "TO_CONTACT",
                "email", "dara@example.com")).andExpect(status().isOk());
        assertThat(rows(partner)).isZero();
        // AC-68-14: In talks, then Agreed: two stage changes, newest first.
        send(patch("/api/partners/" + partner + "/status"), token, Map.of("status", "IN_TALKS")).andExpect(status().isOk());
        send(patch("/api/partners/" + partner + "/status"), token, Map.of("status", "AGREED")).andExpect(status().isOk());
        // AC-68-15: Active then Completed stay in the Agreed stage: rows, but no shown change.
        send(patch("/api/partners/" + partner + "/status"), token, Map.of("status", "ACTIVE")).andExpect(status().isOk());
        send(patch("/api/partners/" + partner + "/status"), token, Map.of("status", "COMPLETED")).andExpect(status().isOk());
        assertThat(rows(partner)).isEqualTo(4);
        JsonNode history = read(send(get("/api/partners/" + partner + "/stage-history"), token, null));
        assertThat(history.get("changes").size()).isEqualTo(2);
        assertThat(history.get("changes").get(0).get("fromStage").asString()).isEqualTo("IN_TALKS");
        assertThat(history.get("changes").get(0).get("toStage").asString()).isEqualTo("AGREED");
        assertThat(history.get("changes").get(1).get("fromStage").asString()).isEqualTo("IDENTIFIED");
        // GM-FR-08: the week's summary lists them, oldest first, under the partner's name.
        JsonNode changes = read(send(get("/api/growth/weekly"), token, null)).get("stageChanges");
        assertThat(changes.size()).isEqualTo(2);
        assertThat(changes.get(1).get("partnerName").asString()).isEqualTo("Dara");
        assertThat(changes.get(1).get("toStage").asString()).isEqualTo("AGREED");
        send(get("/api/partners/" + partner + "/stage-history"), stranger, null).andExpect(status().isNotFound());
        assertThat(send(get("/api/account/export"), token, null).andReturn().getResponse().getContentAsString())
                .contains("partnerStatusChanges").contains("COMPLETED");
    }

    @Test
    void aGapHasOneSourceAndCanBeClosed() throws Exception {
        String token = user("gap");
        String stranger = user("gap-other");
        Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
        long helper = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/helpers",
                Map.of("category", "MONEY", "kind", "PERSON", "name", "Bank adviser"));
        long partner = PlanFixture.createdId(mockMvc, objectMapper, token, "/api/partners", Map.of("name", "Sokha", "supportType", "FINANCIAL", "status", "TO_CONTACT"));
        long theirs = PlanFixture.createdId(mockMvc, objectMapper, stranger, "/api/partners", Map.of("name", "Not yours", "supportType", "MENTOR", "status", "TO_CONTACT"));
        JsonNode gap = read(send(post("/api/growth/goal-gaps"), token, Map.of("goalId", branch.goalId(), "gapType", "RESOURCE",
                "description", "Start-up money", "resourceType", "MONEY")).andExpect(status().isCreated()));
        long id = gap.get("id").asLong();
        assertThat(gap.get("sourceNeeded").asBoolean()).isTrue();
        assertThat(gap.get("resourceType").asString()).isEqualTo("MONEY");
        // AC-68-17: a helper is a source.
        send(put("/api/growth/goal-gaps/" + id), token, gapBody(branch.goalId(), Map.of("helperId", helper, "resourceType", "MONEY")))
                .andExpect(jsonPath("$.sourceNeeded").value(false))
                .andExpect(jsonPath("$.helperName").value("Bank adviser"));
        // AC-68-18: switching to a partner leaves only the partner.
        send(put("/api/growth/goal-gaps/" + id), token, gapBody(branch.goalId(), Map.of("partnerId", partner)))
                .andExpect(jsonPath("$.partnerName").value("Sokha"))
                .andExpect(jsonPath("$.helperId").doesNotExist());
        // BR-68-4: two sources are refused; AC-68-19: another user's partner is not found.
        send(put("/api/growth/goal-gaps/" + id), token, gapBody(branch.goalId(), Map.of("partnerId", partner, "source", "Dara")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Choose one source: a partner, a helper or text."));
        send(put("/api/growth/goal-gaps/" + id), token, gapBody(branch.goalId(), Map.of("partnerId", theirs)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("We could not find this item."));
        // AC-68-23: a skill gap keeps no resource type.
        send(post("/api/growth/goal-gaps"), token, Map.of("goalId", branch.goalId(), "gapType", "SKILL", "description", "Bookkeeping",
                "resourceType", "MONEY")).andExpect(jsonPath("$.resourceType").doesNotExist());
        // AC-68-21, BR-68-8: a closed gap with no source is not "Source needed".
        send(put("/api/growth/goal-gaps/" + id), token, gapBody(branch.goalId(), Map.of())).andExpect(jsonPath("$.sourceNeeded").value(true));
        assertThat(gapsWithoutSource(token)).contains(id);
        send(put("/api/growth/goal-gaps/" + id + "/closed"), token, Map.of("closed", true))
                .andExpect(jsonPath("$.closedAt").isNotEmpty())
                .andExpect(jsonPath("$.sourceNeeded").value(false));
        assertThat(gapsWithoutSource(token)).doesNotContain(id);
        // AC-68-22: reopening brings it back.
        send(put("/api/growth/goal-gaps/" + id + "/closed"), token, Map.of("closed", false))
                .andExpect(jsonPath("$.closedAt").doesNotExist())
                .andExpect(jsonPath("$.sourceNeeded").value(true));
        send(put("/api/growth/goal-gaps/" + id + "/closed"), stranger, Map.of("closed", true)).andExpect(status().isNotFound());
    }

    @Test
    void planYourWeekIsSentOnMondaysOnly() throws Exception {
        String email = "v68-plan-" + System.nanoTime() + "@example.com";
        String token = register(email);
        // AC-68-32: off for a new user.
        send(get("/api/account/reminders"), token, null).andExpect(jsonPath("$.planWeek").value(false));
        send(put("/api/account/reminders"), token, Map.of("enabled", false, "timeZone", "UTC", "planWeek", true, "morningHour", 7))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.planWeek").value(true));
        LocalDate monday = today().plusWeeks(1).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        clearInvocations(reminderMailer);
        // AC-68-31: Monday 07:05 once; not before the hour, not twice, not on Tuesday.
        reminderRunner.remindIfDue(userId(email), monday.atTime(6, 55).toInstant(ZoneOffset.UTC));
        verify(reminderMailer, never()).send(anyString(), any(), any());
        reminderRunner.remindIfDue(userId(email), monday.atTime(7, 5).toInstant(ZoneOffset.UTC));
        reminderRunner.remindIfDue(userId(email), monday.atTime(9, 5).toInstant(ZoneOffset.UTC));
        reminderRunner.remindIfDue(userId(email), monday.plusDays(1).atTime(7, 5).toInstant(ZoneOffset.UTC));
        ArgumentCaptor<ReminderMail> body = ArgumentCaptor.forClass(ReminderMail.class);
        verify(reminderMailer, times(1)).send(eq(email), body.capture(), any());
        assertThat(body.getValue().subject()).isEqualTo("Plan your week");
        assertThat(body.getValue().text()).contains("choose the tasks you will do this week").contains("/tasks?view=week");
    }

    @Test
    void mentoringFiguresAreAnonymousWithATenUserFloor() throws Exception {
        String adminEmail = "v68-metrics-admin-" + System.nanoTime() + "@example.com";
        String admin = register(adminEmail);
        jdbc.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        // AC-68-30: an empty month has too few users for every Mentoring figure.
        JsonNode empty = section(read(send(get("/api/admin/growth-metrics").param("month", "1998-05"), admin, null)
                .andExpect(status().isOk())), "mentoring");
        for (JsonNode metric : empty.get("metrics")) {
            assertThat(metric.get("tooFew").asBoolean()).as(metric.get("key").asString()).isTrue();
        }

        // AC-68-29: twelve users who signed up on 10 June 2002.
        LocalDate signUp = LocalDate.of(2002, 6, 10);
        LocalDate monday = LocalDate.of(2002, 6, 10);
        List<String> emails = new ArrayList<>();
        for (int index = 0; index < 12; index++) {
            String email = "v68-metrics-" + index + "-" + System.nanoTime() + "@example.com";
            String token = register(email);
            emails.add(email);
            long userId = userId(email);
            jdbc.update("update app_users set created_at = ? where id = ?", Timestamp.valueOf(signUp.atStartOfDay()), userId);
            Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);
            long task = task(token, branch.stepId(), "Task", monday.plusDays(2), Map.of("plannedWeek", monday.toString()));
            if (index < 6) {
                send(patch("/api/tasks/" + task + "/status"), token, Map.of("status", "COMPLETED")).andExpect(status().isOk());
            }
            // BO-1: nine made their plan within 7 days, three later.
            LocalDateTime made = (index < 9 ? signUp.plusDays(2) : signUp.plusDays(15)).atStartOfDay();
            for (String table : List.of("dreams", "goals", "vision_steps", "task_items")) {
                jdbc.update("update " + table + " set created_at = ? where user_id = ?", Timestamp.valueOf(made), userId);
            }
            // NFR-02: module 1 opened and done 15 minutes later (one sitting); a 30-hour one is left out.
            LocalDateTime opened = LocalDateTime.of(2002, 6, 15, 9, 0);
            jdbc.update("insert into module_opens (user_id, module_number, first_opened_at) values (?, 1, ?)", userId, Timestamp.valueOf(opened));
            jdbc.update("insert into module_completions (user_id, module_number, completed_at, action_done_at, created_at, updated_at) "
                    + "values (?, 1, ?, ?, ?, ?)", userId, Timestamp.valueOf(opened), Timestamp.valueOf(opened.plusMinutes(index == 11 ? 1800 : 15)),
                    Timestamp.valueOf(opened), Timestamp.valueOf(opened));
            // Profile improves: four of twelve retakes went up.
            profile(userId, LocalDate.of(2002, 3, 1), 30);
            profile(userId, LocalDate.of(2002, 6, 20), index < 4 ? 35 : 28);
        }
        String body = send(get("/api/admin/growth-metrics").param("month", "2002-06"), admin, null)
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        for (String email : emails) {
            assertThat(body).doesNotContain(email);
        }
        JsonNode report = objectMapper.readTree(body);
        assertThat(report.get("sections").get(1).get("key").asString()).isEqualTo("mentoring");
        assertThat(report.get("stageHistorySince").asString()).isNotBlank();
        JsonNode mentoring = section(report, "mentoring");
        assertThat(metric(mentoring, "quickStart").get("value").asDouble()).isEqualTo(75.0);
        assertThat(metric(mentoring, "quickStart").get("met").asBoolean()).isFalse();
        assertThat(metric(mentoring, "weeklyTasksDone").get("value").asDouble()).isEqualTo(50.0);
        assertThat(metric(mentoring, "sessionTime").get("value").asDouble()).isEqualTo(15.0);
        assertThat(metric(mentoring, "sessionTime").get("met").asBoolean()).isTrue();
        assertThat(metric(mentoring, "sessionTime").get("base").asInt()).isEqualTo(11);
        assertThat(metric(mentoring, "profileImproves").get("value").asDouble()).isEqualTo(33.3);
        assertThat(metric(mentoring, "profileImproves").get("target").isNull()).isTrue();
        // Nobody in these cohorts: the 10-user floor holds.
        assertThat(metric(mentoring, "pathFinished").get("tooFew").asBoolean()).isTrue();
        assertThat(metric(mentoring, "partnerAgreed").get("tooFew").asBoolean()).isTrue();
        // BO-5 is shown once, under Shared.
        assertThat(section(report, "shared").toString()).contains("retention");
        assertThat(mentoring.toString()).doesNotContain("retention");
        // V69 (DC-FR-10, AC-69-28): the Dream conversion section follows, with the same users and no retention of its own.
        assertThat(report.get("sections").get(2).get("key").asString()).isEqualTo("dreamConversion");
        JsonNode conversion = section(report, "dreamConversion");
        // Nobody wrote a backup path, so no plan counts as a quick vision.
        assertThat(metric(conversion, "quickVision").get("value").asDouble()).isZero();
        assertThat(metric(conversion, "focusChainDrop").get("tooFew").asBoolean()).isTrue();
        assertThat(conversion.toString()).doesNotContain("retention");
    }

    // ---- helpers ----

    private void profile(long userId, LocalDate takenOn, int total) {
        jdbc.update("insert into profile_assessments (user_id, taken_on, answers, total, band, created_at, updated_at) "
                + "values (?, ?, '3,3,3,3,3,3,3,3,3,3', ?, 'PURSUER', ?, ?)", userId, Date.valueOf(takenOn), total,
                Timestamp.valueOf(takenOn.atStartOfDay()), Timestamp.valueOf(takenOn.atStartOfDay()));
    }

    private long task(String token, long stepId, String title, LocalDate due, Map<String, Object> extra) throws Exception {
        return read(send(post("/api/tasks"), token, taskBody(stepId, title, due, extra)).andExpect(status().isCreated())).get("id").asLong();
    }

    private static Map<String, Object> taskBody(long stepId, String title, LocalDate due, Map<String, Object> extra) {
        Map<String, Object> body = new HashMap<>(Map.of("stepId", stepId, "title", title, "description", "d", "owner", "Me",
                "priority", "MEDIUM", "dueDate", due.toString(), "status", "IN_PROGRESS", "progressPercent", 0));
        body.putAll(extra);
        return body;
    }

    private static Map<String, Object> gapBody(long goalId, Map<String, Object> source) {
        Map<String, Object> body = new HashMap<>(Map.of("goalId", goalId, "gapType", "RESOURCE", "description", "Start-up money"));
        body.putAll(source);
        return body;
    }

    private List<Long> gapsWithoutSource(String token) throws Exception {
        List<Long> ids = new ArrayList<>();
        read(send(get("/api/growth/weekly"), token, null)).get("gapsWithoutSource").forEach(item -> ids.add(item.get("id").asLong()));
        return ids;
    }

    private static Map<Long, String> reasons(JsonNode week) {
        Map<Long, String> reasons = new HashMap<>();
        week.get("tasks").forEach(row -> reasons.put(row.get("id").asLong(), row.get("reason").asString()));
        return reasons;
    }

    private int rows(long partnerId) {
        return jdbc.queryForObject("select count(*) from partner_status_changes where partner_id = ?", Integer.class, partnerId);
    }

    private static JsonNode section(JsonNode report, String key) {
        for (JsonNode section : report.get("sections")) {
            if (section.get("key").asString().equals(key)) {
                return section;
            }
        }
        throw new AssertionError("No section " + key);
    }

    private static JsonNode metric(JsonNode section, String key) {
        for (JsonNode metric : section.get("metrics")) {
            if (metric.get("key").asString().equals(key)) {
                return metric;
            }
        }
        throw new AssertionError("No metric " + key);
    }

    private String user(String prefix) throws Exception {
        String token = register("v68-" + prefix + "-" + System.nanoTime() + "@example.com");
        send(put("/api/daily-log/time-zone"), token, Map.of("timeZone", "UTC")).andExpect(status().isOk());
        return token;
    }

    private String register(String email) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V68 User", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asString();
    }

    private long userId(String email) {
        return jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
    }

    private static LocalDate today() {
        return LocalDate.now(ZoneOffset.UTC);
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
}
