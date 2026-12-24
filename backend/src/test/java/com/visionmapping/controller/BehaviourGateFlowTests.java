package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/**
 * V92 (BRD V92.0.0) phase 5: while a session is asked to verify, the server
 * holds every other call (FR-92-34, AC-92-11); after the code it goes on
 * (FR-92-35). Step-up codes are off in the test profile, so the check itself
 * never asks here; the request is set in the database.
 */
class BehaviourGateFlowTests extends BehaviourFlowSupport {

    @Test
    void anAskedSessionIsHeldUntilItVerifiesAndThenLeftAloneForEightHours() throws Exception {
        String email = "bc-gate-" + UUID.randomUUID() + "@example.com";
        String admin = admin(email);
        change(admin, Map.of("behaviourCheck", true, "action", "ASK"), "Trying ask to verify on the test server");
        perform(post(OWN_PATH + "/agree"), admin, null).andExpect(status().isOk());
        jdbc.update("update auth_sessions set behaviour_check_required_at = current_timestamp where user_id = ? and revoked_at is null",
                userId(email));

        perform(get("/api/v1/dreams"), admin, null).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("BEHAVIOUR_CHECK_REQUIRED"));
        JsonNode status = read(perform(get(OWN_PATH), admin, null).andExpect(status().isOk()));
        assertThat(status.get("verifyRequired").asBoolean()).isTrue();
        assertThat(read(perform(post(OWN_PATH + "/blocks"), admin, BehaviourBlocksFlowTests.block()).andExpect(status().isOk()))
                .get("next").asString()).isEqualTo("VERIFY");

        JsonNode verified = read(perform(post(OWN_PATH + "/verify"), admin, null).andExpect(status().isOk()));
        assertThat(verified.get("verifyRequired").asBoolean()).isFalse();
        perform(get("/api/v1/dreams"), admin, null).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("select count(*) from auth_sessions where user_id = ? and behaviour_quiet_until is not null"
                + " and behaviour_verified_at is not null", Long.class, userId(email))).isOne();
    }

    @Test
    void backToOnlyRecordLetsEveryAskedSessionGo() throws Exception {
        String email = "bc-gate-" + UUID.randomUUID() + "@example.com";
        String admin = admin(email);
        change(admin, Map.of("behaviourCheck", true, "action", "ASK"), "Trying ask to verify on the test server");
        jdbc.update("update auth_sessions set behaviour_check_required_at = current_timestamp where user_id = ?", userId(email));
        perform(get("/api/v1/dreams"), admin, null).andExpect(status().isForbidden());

        // The asked Admin is held too, so another Admin makes the change.
        change(admin(), Map.of("action", "RECORD"), "Back to only record for now");
        perform(get("/api/v1/dreams"), admin, null).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("select count(*) from auth_sessions where user_id = ? and behaviour_check_required_at is not null",
                Long.class, userId(email))).isZero();
    }
}
