package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.support.PlanFixture;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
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

/** V38 (BRD 38): obstacle helpers, their links to obstacles, matching, the coach view and the migration. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HelperFlowTests {

    private static final String PASSWORD = "Steady-Harbor-Lamp-42";
    private static final String HELPERS = "/api/v1/helpers";
    private static final String OBSTACLES = "/api/v1/obstacles";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void helpersAreCreatedListedByCategoryEditedArchivedAndCounted() throws Exception {
        String user = register(email("crud"));
        JsonNode book = read(send(post(HELPERS), user, helper("KNOWLEDGE", "BOOK", "Research Design by Creswell", null))
                .andExpect(status().isCreated()));
        assertThat(book.get("code").asString()).isEqualTo("H-001");
        assertThat(book.get("openObstacles").asInt()).isZero();
        long bookId = book.get("id").asLong();
        send(post(HELPERS), user, helper("KNOWLEDGE", "COURSE", "Intro to statistics", null)).andExpect(status().isCreated());
        long toolId = read(send(post(HELPERS), user, helper("SYSTEM", "ACCESS", "Library database login", null))).get("id").asLong();

        mockMvc.perform(get(HELPERS).param("category", "KNOWLEDGE").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].name").value("Intro to statistics"));
        mockMvc.perform(get(HELPERS + "/summary").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.KNOWLEDGE").value(2))
                .andExpect(jsonPath("$.SYSTEM").value(1))
                .andExpect(jsonPath("$.OTHER").value(0));

        Map<String, Object> edit = helper("KNOWLEDGE", "BOOK", "Research Design (5th edition)", null);
        edit.put("linkUrl", "https://example.com/book");
        send(put(HELPERS + "/" + bookId), user, edit).andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Research Design (5th edition)"))
                .andExpect(jsonPath("$.linkUrl").value("https://example.com/book"));
        Map<String, Object> badLink = helper("KNOWLEDGE", "BOOK", "Bad link", null);
        badLink.put("linkUrl", "javascript:alert(1)");
        send(post(HELPERS), user, badLink).andExpect(status().isBadRequest());

        mockMvc.perform(delete(HELPERS + "/" + toolId).header("Authorization", bearer(user))).andExpect(status().isNoContent());
        mockMvc.perform(get(HELPERS).param("category", "SYSTEM").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.content.length()").value(0));
        mockMvc.perform(get(HELPERS).param("category", "SYSTEM").param("includeArchived", "true").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.content[0].archived").value(true));
        mockMvc.perform(post(HELPERS + "/" + toolId + "/restore").header("Authorization", bearer(user))).andExpect(status().isNoContent());
        // CLAUDE.md rule 12: only an archived helper can be deleted for good.
        mockMvc.perform(delete(HELPERS + "/" + toolId + "/permanent").header("Authorization", bearer(user)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void anObstacleHoldsManyHelpersEachWithItsOwnStatus() throws Exception {
        String user = register(email("links"));
        long mentor = id(send(post(HELPERS), user, helper("KNOWLEDGE", "PERSON", "Dr Sok", null)));
        long book = id(send(post(HELPERS), user, helper("KNOWLEDGE", "BOOK", "Statistics book", null)));
        long course = id(send(post(HELPERS), user, helper("SKILL", "COURSE", "SPSS course", null)));
        long stepId = PlanFixture.step(mockMvc, objectMapper, user);

        Map<String, Object> body = obstacle(stepId, List.of(link(mentor, "ASKED", "Emailed on Monday"), link(book, null, null),
                link(course, "HELPING", null)));
        JsonNode created = read(send(post(OBSTACLES), user, body).andExpect(status().isCreated()));
        long obstacleId = created.get("id").asLong();
        assertThat(created.get("helpers")).hasSize(3);
        assertThat(created.get("helpers").get(0).get("helpStatus").asString()).isEqualTo("ASKED");
        assertThat(created.get("helpers").get(0).get("note").asString()).isEqualTo("Emailed on Monday");
        assertThat(created.get("helpers").get(1).get("helpStatus").asString()).isEqualTo("TO_ASK");
        assertThat(created.get("helpers").get(2).get("category").asString()).isEqualTo("SKILL");

        // The helper page shows the obstacle and the counts.
        mockMvc.perform(get(HELPERS + "/" + mentor).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.openObstacles").value(1))
                .andExpect(jsonPath("$.asked").value(1))
                .andExpect(jsonPath("$.obstacles[0].obstacleId").value(obstacleId))
                .andExpect(jsonPath("$.obstacles[0].helpStatus").value("ASKED"));

        // The list sent replaces the links; an existing link keeps going with its new status.
        Map<String, Object> update = obstacle(stepId, List.of(link(mentor, "DONE", null)));
        send(put(OBSTACLES + "/" + obstacleId), user, update).andExpect(status().isOk())
                .andExpect(jsonPath("$.helpers.length()").value(1))
                .andExpect(jsonPath("$.helpers[0].helpStatus").value("DONE"));

        // No helpers field keeps the links as they are.
        Map<String, Object> untouched = obstacle(stepId, null);
        untouched.remove("helpers");
        send(put(OBSTACLES + "/" + obstacleId), user, untouched).andExpect(status().isOk())
                .andExpect(jsonPath("$.helpers.length()").value(1));

        // BR-38-1: once each, and at most ten.
        send(put(OBSTACLES + "/" + obstacleId), user, obstacle(stepId, List.of(link(book, null, null), link(book, null, null))))
                .andExpect(status().isBadRequest());
        List<Map<String, Object>> eleven = new ArrayList<>();
        for (int index = 0; index < 11; index++) {
            eleven.add(link(id(send(post(HELPERS), user, helper("OTHER", "OTHER", "Helper " + index, null))), null, null));
        }
        send(put(OBSTACLES + "/" + obstacleId), user, obstacle(stepId, eleven)).andExpect(status().isBadRequest());

        // BR-38-4: an archived helper stays on, marked, but can't be newly added.
        mockMvc.perform(delete(HELPERS + "/" + mentor).header("Authorization", bearer(user))).andExpect(status().isNoContent());
        mockMvc.perform(get(OBSTACLES + "/" + obstacleId).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.helpers[0].archived").value(true));
        mockMvc.perform(delete(HELPERS + "/" + book).header("Authorization", bearer(user))).andExpect(status().isNoContent());
        send(put(OBSTACLES + "/" + obstacleId), user, obstacle(stepId, List.of(link(mentor, "DONE", null), link(book, null, null))))
                .andExpect(status().isBadRequest());

        // Deleting an archived helper for good takes its link off; the obstacle stays.
        mockMvc.perform(delete(HELPERS + "/" + mentor + "/permanent").header("Authorization", bearer(user)))
                .andExpect(status().isNoContent());
        mockMvc.perform(get(OBSTACLES + "/" + obstacleId).header("Authorization", bearer(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.helpers.length()").value(0));
    }

    @Test
    void helpersBelongToTheirOwnerOnly() throws Exception {
        String owner = register(email("owner"));
        String other = register(email("other"));
        long helperId = id(send(post(HELPERS), owner, helper("MONEY", "FUNDING", "Faculty research fund", null)));

        mockMvc.perform(get(HELPERS + "/" + helperId).header("Authorization", bearer(other))).andExpect(status().isNotFound());
        send(put(HELPERS + "/" + helperId), other, helper("MONEY", "FUNDING", "Taken", null)).andExpect(status().isNotFound());
        mockMvc.perform(get(HELPERS).header("Authorization", bearer(other))).andExpect(jsonPath("$.content.length()").value(0));
        // BR-38-2: another user's helper can't be put on my obstacle.
        long stepId = PlanFixture.step(mockMvc, objectMapper, other);
        send(post(OBSTACLES), other, obstacle(stepId, List.of(link(helperId, null, null)))).andExpect(status().isNotFound());
    }

    @Test
    void peopleHelpersLinkToPartnersAndResourcesCannot() throws Exception {
        String user = register(email("partner"));
        long partnerId = id(send(post("/api/v1/partners"), user, Map.of("name", "Ms Dara", "supportType", "ADVISOR", "status", "ACTIVE")));

        send(post(HELPERS), user, helper("DECISION", "PERSON", "Ms Dara", partnerId)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.partnerId").value(partnerId))
                .andExpect(jsonPath("$.partnerName").value("Ms Dara"));
        // D-38-2: a book is never a partner.
        send(post(HELPERS), user, helper("KNOWLEDGE", "BOOK", "A book", partnerId)).andExpect(status().isBadRequest());

        // "Also add as a partner" makes the partner in the same step, with a support type from the category.
        Map<String, Object> newPerson = helper("MONEY", "PERSON", "Mr Vanna", null);
        newPerson.put("alsoAddAsPartner", true);
        JsonNode created = read(send(post(HELPERS), user, newPerson).andExpect(status().isCreated()));
        long newPartner = created.get("partnerId").asLong();
        mockMvc.perform(get("/api/v1/partners/" + newPartner).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.name").value("Mr Vanna"))
                .andExpect(jsonPath("$.supportType").value("FINANCIAL"))
                .andExpect(jsonPath("$.status").value("TO_CONTACT"));

        // BR-38-6 and the permanent partner delete: the helper stays, without the partner.
        mockMvc.perform(delete("/api/v1/partners/" + newPartner).header("Authorization", bearer(user))).andExpect(status().isNoContent());
        mockMvc.perform(get(HELPERS + "/" + created.get("id").asLong()).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.partnerArchived").value(true));
        mockMvc.perform(delete("/api/v1/partners/" + newPartner + "/permanent").header("Authorization", bearer(user)))
                .andExpect(status().isNoContent());
        mockMvc.perform(get(HELPERS + "/" + created.get("id").asLong()).header("Authorization", bearer(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.partnerId").doesNotExist());
    }

    @Test
    void matchMyHelpersListsOnlyThoseThatFitAndOffersPartnersNotYetHelpers() throws Exception {
        String user = register(email("match"));
        long advisor = id(send(post(HELPERS), user, helper("DECISION", "PERSON", "Zara advisor", null)));
        id(send(post(HELPERS), user, helper("SYSTEM", "TOOL", "Alpha tool", null)));
        long busyTool = id(send(post(HELPERS), user, helper("SYSTEM", "TOOL", "Beta tool", null)));
        long stepId = PlanFixture.step(mockMvc, objectMapper, user);
        long onIt = id(send(post(OBSTACLES), user, obstacle(stepId, List.of(link(busyTool, null, null)))));
        long partnerId = id(send(post("/api/v1/partners"), user, Map.of("name", "Mr Advice", "supportType", "ADVISOR", "status", "ACTIVE")));

        JsonNode matches = read(mockMvc.perform(get(OBSTACLES + "/helper-matches").param("obstacleType", "DECISION")
                .header("Authorization", bearer(user))).andExpect(status().isOk()));
        assertThat(matches.get("helpers")).extracting(node -> node.get("id").asLong()).containsExactly(advisor);
        assertThat(matches.get("helpers").get(0).get("sameCategory").asBoolean()).isTrue();
        assertThat(matches.get("partners").get(0).get("id").asLong()).isEqualTo(partnerId);

        // Helpers already on the obstacle are left out.
        JsonNode forObstacle = read(mockMvc.perform(get(OBSTACLES + "/helper-matches").param("obstacleType", "SYSTEM")
                .param("obstacleId", String.valueOf(onIt)).header("Authorization", bearer(user))));
        assertThat(forObstacle.get("helpers")).extracting(node -> node.get("name").asString()).containsExactly("Alpha tool");
    }

    @Test
    void theNumberOfHelpersThatFitIsWhatGetHelpLists() throws Exception {
        String user = register(email("fits"));
        long linux = id(send(post(HELPERS), user, helper("KNOWLEDGE", "COURSE", "Linux Mastery", null)));
        id(send(post(HELPERS), user, helper("KNOWLEDGE", "COURSE", "Java Masterclass", null)));
        long stepId = PlanFixture.step(mockMvc, objectMapper, user);
        Map<String, Object> body = obstacle(stepId, List.of());
        body.put("title", "No Linux or shell experience");
        long obstacleId = id(send(post(OBSTACLES), user, body));

        JsonNode matches = read(mockMvc.perform(get(OBSTACLES + "/helper-matches").param("obstacleType", "KNOWLEDGE")
                .param("obstacleId", String.valueOf(obstacleId)).header("Authorization", bearer(user))));
        assertThat(matches.get("helpers")).extracting(node -> node.get("id").asLong()).containsExactly(linux);
        assertThat(matches.get("helpers").get(0).get("matchedOn").get(0).asString()).isEqualTo("linux");

        JsonNode counts = read(mockMvc.perform(get(OBSTACLES + "/helper-fits").header("Authorization", bearer(user)))
                .andExpect(status().isOk()));
        assertThat(counts).hasSize(1);
        assertThat(counts.get(0).get("obstacleId").asLong()).isEqualTo(obstacleId);
        assertThat(counts.get(0).get("fits").asInt()).isEqualTo(1);
        // Another user sees none of it.
        JsonNode other = read(mockMvc.perform(get(OBSTACLES + "/helper-fits").header("Authorization", bearer(register(email("other"))))));
        assertThat(other).isEmpty();
    }

    @Test
    void aCoachReadsHelpersWithCountsAndCannotChangeThemAndAnAdminCannotReadThem() throws Exception {
        String adminEmail = email("admin");
        String admin = register(adminEmail);
        jdbcTemplate.update("update app_users set role = 'ADMIN' where email = ?", adminEmail);
        String coachEmail = email("coach");
        String coach = register(coachEmail);
        JsonNode cohort = read(send(post("/api/admin/cohorts"), admin, Map.of("name", "Cohort", "coachEmail", coachEmail)));
        String participantEmail = email("participant");
        String participant = register(participantEmail);
        send(post("/api/cohort/join"), participant, Map.of("joinCode", cohort.get("joinCode").asString())).andExpect(status().isOk());
        long helperId = id(send(post(HELPERS), participant, helper("MOTIVATION", "PERSON", "Study buddy", null)));
        long participantId = jdbcTemplate.queryForObject("select id from app_users where email = ?", Long.class, participantEmail);

        mockMvc.perform(get("/api/coach/participants/" + participantId).header("Authorization", bearer(coach)))
                .andExpect(jsonPath("$.helpers[0].name").value("Study buddy"))
                .andExpect(jsonPath("$.helpers[0].obstacles").doesNotExist());
        send(put(HELPERS + "/" + helperId), coach, helper("MOTIVATION", "PERSON", "Changed", null)).andExpect(status().isNotFound());
        mockMvc.perform(get(HELPERS + "/" + helperId).header("Authorization", bearer(admin))).andExpect(status().isNotFound());

        JsonNode export = read(mockMvc.perform(get("/api/v1/account/export").header("Authorization", bearer(participant)))
                .andExpect(status().isOk()));
        assertThat(export.get("helpers").get(0).get("name").asString()).isEqualTo("Study buddy");
    }

    /** V38.3: ?obstacleId= lists only that obstacle's helpers, archived ones included, and only for its owner. */
    @Test
    void theHelperListNarrowsToOneObstaclesHelpers() throws Exception {
        String user = register(email("by-obstacle"));
        long mentor = id(send(post(HELPERS), user, helper("KNOWLEDGE", "PERSON", "Dr Sok", null)));
        long book = id(send(post(HELPERS), user, helper("KNOWLEDGE", "BOOK", "Statistics book", null)));
        id(send(post(HELPERS), user, helper("SKILL", "COURSE", "Not on it", null)));
        long stepId = PlanFixture.step(mockMvc, objectMapper, user);
        long obstacleId = id(send(post(OBSTACLES), user, obstacle(stepId, List.of(link(mentor, null, null), link(book, null, null)))));
        mockMvc.perform(delete(HELPERS + "/" + book).header("Authorization", bearer(user))).andExpect(status().isNoContent());

        mockMvc.perform(get(HELPERS).param("obstacleId", String.valueOf(obstacleId)).param("sort", "name")
                        .header("Authorization", bearer(user)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].name").value("Dr Sok"))
                .andExpect(jsonPath("$.content[1].name").value("Statistics book"))
                .andExpect(jsonPath("$.content[1].archived").value(true));

        String other = register(email("by-obstacle-other"));
        mockMvc.perform(get(HELPERS).param("obstacleId", String.valueOf(obstacleId)).header("Authorization", bearer(other)))
                .andExpect(status().isNotFound());
    }

    /** V38.2: an optional reference code, suggested from the provider's first letter and a running number. */
    @Test
    void aHelperMayHaveAnOptionalReferenceCodeSuggestedFromItsProvider() throws Exception {
        String user = register(email("refcode"));
        String suggestion = HELPERS + "/reference-code-suggestion";
        mockMvc.perform(get(suggestion).param("kind", "COURSE").param("details", "Udemy | Udemy Instructor")
                        .header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.referenceCode").value("U01"));

        Map<String, Object> course = helper("KNOWLEDGE", "COURSE", "Agile Crash Course", null);
        course.put("details", "Udemy | Udemy Instructor");
        course.put("referenceCode", " U01 ");
        long courseId = id(send(post(HELPERS), user, course));
        mockMvc.perform(get(HELPERS + "/" + courseId).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.code").value("H-001")).andExpect(jsonPath("$.referenceCode").value("U01"));
        mockMvc.perform(delete(HELPERS + "/" + courseId).header("Authorization", bearer(user))).andExpect(status().isNoContent());

        // An archived helper's code still counts, so the next suggestion never repeats it.
        mockMvc.perform(get(suggestion).param("kind", "COURSE").param("details", "udemy").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.referenceCode").value("U02"));
        mockMvc.perform(get(suggestion).param("kind", "BOOK").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.referenceCode").value("B01"));
        mockMvc.perform(get(HELPERS).param("search", "u01").param("includeArchived", "true").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.content.length()").value(1));

        Map<String, Object> blank = helper("KNOWLEDGE", "BOOK", "No code book", null);
        blank.put("referenceCode", "   ");
        long blankId = id(send(post(HELPERS), user, blank));
        mockMvc.perform(get(HELPERS + "/" + blankId).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.referenceCode").isEmpty());

        Map<String, Object> tooLong = helper("KNOWLEDGE", "BOOK", "Long code", null);
        tooLong.put("referenceCode", "X".repeat(41));
        send(post(HELPERS), user, tooLong).andExpect(status().isBadRequest());
    }

    /** OH-FR-12: the Helpers and Obstacle Helpers sheets go out with the export and come back in on import. */
    @Test
    void helpersAndTheirLinksSurviveAnExcelExportAndImport() throws Exception {
        String author = register(email("excel-author"));
        Map<String, Object> spss = helper("SKILL", "COURSE", "SPSS course", null);
        spss.put("referenceCode", "C01");
        long course = id(send(post(HELPERS), author, spss));
        long access = id(send(post(HELPERS), author, helper("SYSTEM", "ACCESS", "Lab login", null)));
        long stepId = PlanFixture.step(mockMvc, objectMapper, author);
        send(post(OBSTACLES), author, obstacle(stepId, List.of(link(course, "HELPING", "Week 2 of 6"), link(access, null, null))))
                .andExpect(status().isCreated());

        byte[] workbook = mockMvc.perform(post("/api/excel/export").header("Authorization", bearer(author)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        try (var book = new org.apache.poi.xssf.usermodel.XSSFWorkbook(new java.io.ByteArrayInputStream(workbook))) {
            assertThat(book.getSheet("Helpers").getRow(1).getCell(4).getStringCellValue()).isEqualTo("SPSS course");
            assertThat(book.getSheet("Helpers").getRow(0).getCell(8).getStringCellValue()).isEqualTo("Reference Code");
            assertThat(book.getSheet("Helpers").getRow(1).getCell(8).getStringCellValue()).isEqualTo("C01");
            assertThat(book.getSheet("Obstacle Helpers").getLastRowNum()).isEqualTo(2);
        }

        String importer = register(email("excel-importer"));
        var upload = new org.springframework.mock.web.MockMultipartFile("file", "helpers.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", workbook);
        JsonNode summary = read(mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/excel/import").file(upload).header("Authorization", bearer(importer)))
                .andExpect(status().isOk()));
        assertThat(summary.get("rowsBySheet").get("Helpers").asInt()).isEqualTo(2);
        assertThat(summary.get("rowsBySheet").get("Obstacle Helpers").asInt()).isEqualTo(2);
        assertThat(summary.get("skippedRecords").asInt()).isZero();

        JsonNode obstacles = read(mockMvc.perform(get(OBSTACLES).header("Authorization", bearer(importer))));
        JsonNode helpers = obstacles.get("content").get(0).get("helpers");
        assertThat(helpers).hasSize(2);
        assertThat(helpers.get(0).get("name").asString()).isEqualTo("SPSS course");
        assertThat(helpers.get(0).get("helpStatus").asString()).isEqualTo("HELPING");
        assertThat(helpers.get(0).get("note").asString()).isEqualTo("Week 2 of 6");
        JsonNode imported = read(mockMvc.perform(get(HELPERS).param("search", "spss").header("Authorization", bearer(importer))));
        assertThat(imported.get("content").get(0).get("referenceCode").asString()).isEqualTo("C01");
    }

    /** OH-NFR-06, D-38-5: the migration keeps every obstacle-partner pairing as a helper link. */
    @Test
    void theMigrationTurnsEachRequiredPartnerIntoAHelperLink() throws Exception {
        String userEmail = email("migrate");
        String user = register(userEmail);
        long contacted = id(send(post("/api/v1/partners"), user, Map.of("name", "Contacted mentor", "supportType", "MENTOR",
                "status", "CONTACTED")));
        long fresh = id(send(post("/api/v1/partners"), user, Map.of("name", "New sponsor", "supportType", "FINANCIAL",
                "status", "TO_CONTACT")));
        long stepId = PlanFixture.step(mockMvc, objectMapper, user);
        long first = id(send(post(OBSTACLES), user, obstacle(stepId, null)));
        long second = id(send(post(OBSTACLES), user, obstacle(stepId, null)));
        long third = id(send(post(OBSTACLES), user, obstacle(stepId, null)));
        jdbcTemplate.update("update obstacles set required_partner_id = ?, obstacle_type = 'KNOWLEDGE' where id = ?", contacted, first);
        jdbcTemplate.update("update obstacles set required_partner_id = ?, obstacle_type = 'DECISION', "
                + "updated_at = dateadd('DAY', 1, updated_at) where id = ?", contacted, second);
        jdbcTemplate.update("update obstacles set required_partner_id = ?, obstacle_type = 'MONEY' where id = ?", fresh, third);

        String sql = Files.readString(Path.of("src/main/resources/db/migration/V105__obstacle_helpers.sql"));
        for (String statement : sql.substring(sql.indexOf("INSERT INTO helpers")).split(";")) {
            if (!statement.isBlank()) {
                jdbcTemplate.execute(statement);
            }
        }

        long userId = jdbcTemplate.queryForObject("select id from app_users where email = ?", Long.class, userEmail);
        assertThat(jdbcTemplate.queryForObject("select count(*) from helpers where user_id = ?", Integer.class, userId)).isEqualTo(2);
        // The category is the type of the partner's most recently updated obstacle.
        assertThat(jdbcTemplate.queryForObject("select category from helpers where partner_id = ?", String.class, contacted))
                .isEqualTo("DECISION");
        mockMvc.perform(get(OBSTACLES + "/" + first).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.helpers[0].partnerId").value(contacted))
                .andExpect(jsonPath("$.helpers[0].helpStatus").value("ASKED"));
        mockMvc.perform(get(OBSTACLES + "/" + second).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.helpers[0].partnerId").value(contacted));
        mockMvc.perform(get(OBSTACLES + "/" + third).header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.helpers[0].name").value("New sponsor"))
                .andExpect(jsonPath("$.helpers[0].helpStatus").value("TO_ASK"));
        // The pairings: three before, three links after.
        assertThat(jdbcTemplate.queryForObject("select count(*) from obstacle_helpers where obstacle_id in (?, ?, ?)", Integer.class,
                first, second, third)).isEqualTo(3);
        // Clean up so a later run of this statement elsewhere finds nothing of ours left to copy.
        jdbcTemplate.update("update obstacles set required_partner_id = null where id in (?, ?, ?)", first, second, third);
    }

    /** V109 (FR-109-03, FR-109-04, NFR-109-03): Resources counts resources only; People filters by the kind of obstacle. */
    @Test
    void resourcesAreCountedWithoutPeopleAndPeopleAreFoundByWhatTheyHelpWith() throws Exception {
        String user = register(email("v109"));
        send(post(HELPERS), user, helper("KNOWLEDGE", "PERSON", "Vanna Keo", null)).andExpect(status().isCreated());
        send(post(HELPERS), user, helper("KNOWLEDGE", "ORGANIZATION", "Health Institute", null)).andExpect(status().isCreated());
        long book = id(send(post(HELPERS), user, helper("KNOWLEDGE", "BOOK", "Old book", null)));
        mockMvc.perform(delete(HELPERS + "/" + book).header("Authorization", bearer(user))).andExpect(status().isNoContent());

        mockMvc.perform(get(HELPERS + "/summary").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.KNOWLEDGE").value(2));
        mockMvc.perform(get(HELPERS + "/summary").param("resourcesOnly", "true").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.KNOWLEDGE").value(0));
        mockMvc.perform(get(HELPERS + "/summary").param("resourcesOnly", "true").param("includeArchived", "true")
                        .header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.KNOWLEDGE").value(1));
        mockMvc.perform(get(HELPERS).param("resourcesOnly", "true").param("includeArchived", "true")
                        .header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Old book"));

        // People helpers get their partner when they are asked; link one here.
        long mentor = id(send(post(HELPERS), user, helper("MONEY", "PERSON", "Lina Chan", null)));
        send(post(HELPERS + "/" + mentor + "/partner"), user, Map.of()).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/partners").param("helpsWith", "MONEY").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Lina Chan"));
        mockMvc.perform(get("/api/v1/partners").param("helpsWith", "TIME").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.totalElements").value(0));
        String other = register(email("v109-other"));
        mockMvc.perform(get("/api/v1/partners").param("helpsWith", "MONEY").header("Authorization", bearer(other)))
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    /** V109 (FR-109-18, FR-109-20): People says what each person helps with, and filters by where the help stands. */
    @Test
    void peopleSayWhatTheyHelpWithAndAreFilteredByWhereTheHelpStands() throws Exception {
        String user = register(email("v109-help"));
        long step = com.visionmapping.support.PlanFixture.branch(mockMvc, objectMapper, user).stepId();
        long nary = id(send(post(HELPERS), user, helper("KNOWLEDGE", "PERSON", "Nary Sun", null)));
        send(post("/api/v1/partners"), user, Map.of("name", "Bora Kim", "supportType", "OTHER", "status", "TO_CONTACT"))
                .andExpect(status().isCreated());
        send(post("/api/v1/obstacles"), user, obstacle(step, List.of(link(nary, "ASKED", null)))).andExpect(status().isCreated());
        send(post("/api/v1/obstacles"), user, obstacle(step, List.of(link(nary, "TO_ASK", null)))).andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/partners").param("sort", "name,asc").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.content[0].openObstacles.length()").value(0))
                .andExpect(jsonPath("$.content[1].openObstacles.length()").value(2))
                .andExpect(jsonPath("$.content[1].openObstacles[0].helpStatus").value("TO_ASK"))
                .andExpect(jsonPath("$.content[1].openObstacles[1].helpStatus").value("ASKED"))
                .andExpect(jsonPath("$.content[1].openObstacles[1].askedOn").isNotEmpty());
        for (String state : List.of("ASKED", "TO_ASK")) {
            mockMvc.perform(get("/api/v1/partners").param("help", state).header("Authorization", bearer(user)))
                    .andExpect(jsonPath("$.totalElements").value(1))
                    .andExpect(jsonPath("$.content[0].name").value("Nary Sun"));
        }
        mockMvc.perform(get("/api/v1/partners").param("help", "HELPING").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get("/api/v1/partners").param("help", "NOT_LINKED").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Bora Kim"));
        // FR-109-25: a stage takes its finer statuses with it.
        send(post("/api/v1/partners"), user, Map.of("name", "Chea Lim", "supportType", "OTHER", "status", "WAITING"))
                .andExpect(status().isCreated());
        mockMvc.perform(get("/api/v1/partners").param("stage", "IN_TALKS").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Chea Lim"));
        mockMvc.perform(get("/api/v1/partners").param("stage", "DECLINED").header("Authorization", bearer(user)))
                .andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get("/api/v1/partners").param("help", "ASKED").header("Authorization", bearer(register(email("v109-else")))))
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    // ---------- helpers ----------

    private static Map<String, Object> helper(String category, String kind, String name, Long partnerId) {
        Map<String, Object> body = new HashMap<>();
        body.put("category", category);
        body.put("kind", kind);
        body.put("name", name);
        body.put("partnerId", partnerId);
        return body;
    }

    private static Map<String, Object> link(long helperId, String helpStatus, String note) {
        Map<String, Object> body = new HashMap<>();
        body.put("helperId", helperId);
        body.put("helpStatus", helpStatus);
        body.put("note", note);
        return body;
    }

    private static Map<String, Object> obstacle(long stepId, List<Map<String, Object>> helpers) {
        Map<String, Object> body = new HashMap<>(Map.of("title", "I can't analyse my survey data", "obstacleType", "KNOWLEDGE",
                "severity", "HIGH", "status", "OPEN", "relatedStepId", stepId));
        body.put("helpers", helpers);
        return body;
    }

    private long id(ResultActions result) throws Exception {
        return read(result.andExpect(status().isCreated())).get("id").asLong();
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private static String email(String prefix) {
        return "v38-" + prefix + "-" + System.nanoTime() + "@example.com";
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String token, Object body) throws Exception {
        return mockMvc.perform(request.header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private String register(String email) throws Exception {
        String content = mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "V38 Test User", "email", email, "password", PASSWORD))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(content).get("token").asString();
    }
}
