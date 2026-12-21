package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture;
import com.visionmapping.support.PlanFixture.Branch;
import java.io.ByteArrayInputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** V81 phase 6 (verify): AC-81-08, NFR-81-05 and NFR-81-06 checked against the running API. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReviewV81VerifyTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    /** AC-81-08: a review written the old way, with only the text boxes, opens, edits and exports as before. */
    @Test
    void aReviewWrittenBeforeV81OpensEditsAndExports() throws Exception {
        String user = register();
        Map<String, Object> old = new HashMap<>(Map.of("reviewType", "WEEKLY", "reviewDate", "2026-11-08T18:00:00",
                "summary", "An old weekly review", "completedTasks", "T-001 Search PubMed", "delayedTasks", "T-002 Save articles",
                "blockedTasks", "T-004 Ethics approval", "lessonsLearned", "Start earlier", "nextActions", "Ask the board"));
        long id = read(send(post("/api/reviews"), user, old).andExpect(status().isCreated())).get("id").asLong();

        JsonNode opened = read(mockMvc.perform(get("/api/reviews/" + id).header("Authorization", "Bearer " + user))
                .andExpect(status().isOk()));
        assertThat(opened.get("draft").asBoolean()).isFalse();
        assertThat(opened.get("completedTasks").asString()).isEqualTo("T-001 Search PubMed");
        assertThat(opened.get("topItems")).isEmpty();

        old.put("summary", "An old weekly review, edited");
        JsonNode edited = read(send(put("/api/reviews/" + id), user, old).andExpect(status().isOk()));
        assertThat(edited.get("summary").asString()).isEqualTo("An old weekly review, edited");
        assertThat(edited.get("lessonsLearned").asString()).isEqualTo("Start earlier");

        assertThat(exportedSummaries(user)).containsExactly("An old weekly review, edited");
    }

    /** NFR-81-06: an unfinished review is left out of the Excel export until it is finished. */
    @Test
    void anUnfinishedReviewIsNotExported() throws Exception {
        String user = register();
        long draft = read(send(post("/api/reviews"), user, Map.of("reviewType", "WEEKLY", "draft", true, "summary", "Half written"))
                .andExpect(status().isCreated())).get("id").asLong();
        send(post("/api/reviews"), user, Map.of("reviewType", "MONTHLY", "summary", "Finished month")).andExpect(status().isCreated());

        assertThat(exportedSummaries(user)).containsExactly("Finished month");

        send(put("/api/reviews/" + draft), user, Map.of("reviewType", "WEEKLY", "draft", false, "summary", "Half written"))
                .andExpect(status().isOk());
        assertThat(exportedSummaries(user)).containsExactlyInAnyOrder("Finished month", "Half written");
    }

    /** NFR-81-05: the period answers in under 1 second for a user with 1,000 tasks. */
    @Test
    void thePeriodAnswersQuicklyWithAThousandTasks() throws Exception {
        String user = register();
        Branch plan = PlanFixture.branch(mockMvc, objectMapper, user);
        long first = PlanFixture.createdId(mockMvc, objectMapper, user, "/api/tasks", Map.of("stepId", plan.stepId(),
                "title", "Task 0", "owner", "Me", "dueDate", "2026-01-05", "priority", "MEDIUM", "status", "NOT_STARTED", "progressPercent", 0));
        copyTask(first, 999);
        Long userId = jdbc.queryForObject("select user_id from task_items where id = ?", Long.class, first);
        // A third finished this week, a third blocked, a third overdue: every list of the period has work to do.
        jdbc.update("update task_items set status = 'COMPLETED', progress_percent = 100, completed_at = current_timestamp "
                + "where user_id = ? and mod(id, 3) = 0", userId);
        jdbc.update("update task_items set status = 'BLOCKED', blocker_reason = 'Waiting' where user_id = ? and mod(id, 3) = 1", userId);
        assertThat(jdbc.queryForObject("select count(*) from task_items where user_id = ?", Integer.class, userId)).isEqualTo(1000);

        period(user, "WEEKLY");
        long begin = System.nanoTime();
        JsonNode week = period(user, "WEEKLY");
        long millis = (System.nanoTime() - begin) / 1_000_000;
        assertThat(week.get("completed").size() + week.get("stuck").size() + week.get("overdue").size()).isGreaterThan(900);
        assertThat(millis).as("GET /api/reviews/period with 1,000 tasks, in ms").isLessThan(1000);

        begin = System.nanoTime();
        period(user, "MONTHLY");
        assertThat((System.nanoTime() - begin) / 1_000_000).as("monthly period with 1,000 tasks, in ms").isLessThan(1000);
    }

    private JsonNode period(String user, String type) throws Exception {
        return read(mockMvc.perform(get("/api/reviews/period").param("type", type).header("Authorization", "Bearer " + user))
                .andExpect(status().isOk()));
    }

    /** Copies one task row {@code count} times, each with its own code, straight in the database. */
    private void copyTask(long id, int count) {
        List<String> columns = jdbc.queryForList("select column_name from information_schema.columns where lower(table_name) = 'task_items'",
                String.class).stream().filter(column -> !"id".equalsIgnoreCase(column)).toList();
        String into = String.join(", ", columns);
        String values = columns.stream().map(column -> "code".equalsIgnoreCase(column) ? "?" : column).collect(Collectors.joining(", "));
        String sql = "insert into task_items (" + into + ") select " + values + " from task_items where id = ?";
        List<Object[]> rows = new ArrayList<>();
        for (int i = 1; i <= count; i++) {
            rows.add(new Object[] {"T-V81-" + i, id});
        }
        jdbc.batchUpdate(sql, rows);
    }

    private List<String> exportedSummaries(String user) throws Exception {
        byte[] workbook = mockMvc.perform(post("/api/excel/export").header("Authorization", "Bearer " + user))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        try (XSSFWorkbook book = new XSSFWorkbook(new ByteArrayInputStream(workbook))) {
            Sheet sheet = book.getSheet("Reviews");
            List<String> summaries = new ArrayList<>();
            for (Row row : sheet) {
                if (row.getRowNum() > 0) {
                    summaries.add(row.getCell(5).getStringCellValue());
                }
            }
            return summaries;
        }
    }

    private String register() throws Exception {
        String email = "review-v81-verify-" + System.nanoTime() + "@example.com";
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Review Verifier", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
