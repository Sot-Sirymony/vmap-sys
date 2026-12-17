package com.visionmapping.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.visionmapping.dto.response.GrowthMetricsResponses.Metric;
import com.visionmapping.support.PlanFixture;
import com.visionmapping.support.PlanFixture.Branch;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * V69 (DC-FR-10): the Dream conversion figures, read straight from the component. Twelve users sign up in
 * April 2003, a month no other test uses, so every figure below is theirs alone.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GrowthDreamConversionMetricsTests {

    private static final LocalDate FIRST = LocalDate.of(2003, 4, 1);
    private static final LocalDate LAST = LocalDate.of(2003, 4, 30);

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private GrowthDreamConversionMetrics metrics;

    @Test
    void anEmptyMonthHasTooFewUsersForEveryFigure() {
        List<Metric> empty = metrics.metrics(LocalDate.of(1997, 3, 1), LocalDate.of(1997, 3, 31), Set.of());
        assertThat(empty).extracting(Metric::key).startsWith("quickVision", "focusChainDrop", "stepsDone", "engines",
                "visionMapTime", "backupSwitches", "criticismChangesMade", "partnersAgreed", "launchLAUNCH_PAD",
                "launchLIFT_OFF", "launchCLIMB", "launchNEAR_ORBIT", "launchORBIT");
        // Launch stages read every current dream as it stands now, so only the month's figures are checked.
        assertThat(empty.subList(0, 8)).allSatisfy(metric -> assertThat(metric.tooFew()).as(metric.key()).isTrue());
        assertThat(empty.get(0).value()).isNull();
    }

    @Test
    void twelveUsersInAMonthGiveEachFigure() throws Exception {
        LocalDate signUp = LocalDate.of(2003, 4, 7);
        Set<Long> active = new HashSet<>();
        for (int index = 0; index < 12; index++) {
            String email = "v69-metrics-" + index + "-" + System.nanoTime() + "@example.com";
            String token = register(email);
            long userId = jdbc.queryForObject("select id from app_users where email = ?", Long.class, email);
            active.add(userId);
            jdbc.update("update app_users set created_at = ? where id = ?", Timestamp.valueOf(signUp.atStartOfDay()), userId);
            Branch branch = PlanFixture.branch(mockMvc, objectMapper, token);

            // BO-1: nine wrote dream, goal, step and backup path within 7 days; three later.
            LocalDateTime made = (index < 9 ? signUp.plusDays(2) : signUp.plusDays(15)).atTime(9, 0);
            jdbc.update("update dreams set created_at = ? where user_id = ?", Timestamp.valueOf(made), userId);
            jdbc.update("update goals set created_at = ? where user_id = ?", Timestamp.valueOf(made), userId);
            // NFR-02: the first step comes 20 minutes after the dream, in one sitting.
            jdbc.update("update vision_steps set created_at = ?, backup_path = 'Ask a friend', planned_week = ?, status = ? where id = ?",
                    Timestamp.valueOf(made.plusMinutes(20)), Date.valueOf(signUp), index < 6 ? "COMPLETED" : "NOT_STARTED",
                    branch.stepId());
            // Ten switched to the backup path in the month.
            if (index < 10) {
                jdbc.update("update vision_steps set path_switched_at = ? where id = ?",
                        Timestamp.valueOf(LocalDateTime.of(2003, 4, 15, 12, 0)), branch.stepId());
            }
            // Eleven made a planned change in the month.
            if (index < 11) {
                jdbc.update("insert into criticism_entries (user_id, entry_date, source, what_said, change_planned, change_made_on,"
                        + " created_at, updated_at) values (?, ?, 'Mentor', 'Too long', 'Shorter', ?, ?, ?)", userId,
                        Date.valueOf(signUp), Date.valueOf(LocalDate.of(2003, 4, 20)), Timestamp.valueOf(made), Timestamp.valueOf(made));
            }
            // BO-2: the focus chain (fear) drops from 8 to 4 over 68 days.
            fullCheck(userId, LocalDate.of(2003, 2, 1), "5,8,5,5,5,5");
            fullCheck(userId, LocalDate.of(2003, 4, 10), "5,4,5,5,5,5");
        }

        Map<String, Metric> byKey = new java.util.HashMap<>();
        metrics.metrics(FIRST, LAST, active).forEach(metric -> byKey.put(metric.key(), metric));

        assertThat(byKey.get("quickVision").value()).isEqualTo(75.0);
        assertThat(byKey.get("quickVision").met()).isFalse();
        assertThat(byKey.get("focusChainDrop").value()).isEqualTo(4.0);
        assertThat(byKey.get("focusChainDrop").met()).isTrue();
        assertThat(byKey.get("stepsDone").value()).isEqualTo(50.0);
        assertThat(byKey.get("engines").value()).isZero();
        assertThat(byKey.get("engines").base()).isEqualTo(12);
        assertThat(byKey.get("visionMapTime").value()).isEqualTo(20.0);
        assertThat(byKey.get("visionMapTime").met()).isTrue();
        assertThat(byKey.get("backupSwitches").value()).isEqualTo(10.0);
        assertThat(byKey.get("criticismChangesMade").value()).isEqualTo(11.0);
        assertThat(byKey.get("partnersAgreed").tooFew()).isTrue();
        assertThat(byKey).containsKeys("launchLAUNCH_PAD", "launchORBIT");
    }

    private void fullCheck(long userId, LocalDate takenOn, String scores) {
        jdbc.update("insert into chain_full_checks (user_id, taken_on, answers, scores, focus_chain, created_at, updated_at)"
                + " values (?, ?, '5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5', ?, 'fearScore', ?, ?)", userId, Date.valueOf(takenOn),
                scores, Timestamp.valueOf(takenOn.atStartOfDay()), Timestamp.valueOf(takenOn.atStartOfDay()));
    }

    private String register(String email) throws Exception {
        return objectMapper.readTree(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V69 Metrics", "email", email,
                                "password", "Steady-Harbor-Lamp-42"))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("token").asText();
    }
}
