package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.behaviour.BehaviourProfileService;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/**
 * V92 (BRD V92.0.0) phase 3: blocks of summary numbers (FR-92-10 to FR-92-12,
 * FR-92-20 to FR-92-25, NFR-92-05, NFR-92-09, AC-92-07 to AC-92-10, AC-92-14).
 */
class BehaviourBlocksFlowTests extends BehaviourFlowSupport {

    static final String BLOCKS = OWN_PATH + "/blocks";

    @Autowired
    BehaviourProfileService profileService;

    @Test
    void withoutConsentABlockIsRefusedAndNothingIsStored() throws Exception {
        String email = "bc-off-" + UUID.randomUUID() + "@example.com";
        String admin = admin(email);
        assertThat(next(admin, block())).isEqualTo("STOP");

        change(admin, Map.of("behaviourCheck", true), "Trying it with admins first");
        assertThat(next(admin, block())).as("on, but this person has not agreed").isEqualTo("STOP");
        assertThat(count("behaviour_blocks", email)).isZero();
        assertThat(count("behaviour_profiles", email)).isZero();
    }

    @Test
    void anAgreedBlockIsKeptSealedWithoutAnyTypedTextAndTheSwitchStopsIt() throws Exception {
        String email = "bc-on-" + UUID.randomUUID() + "@example.com";
        String admin = admin(email);
        change(admin, Map.of("behaviourCheck", true), "Trying it with admins first");
        perform(post(OWN_PATH + "/agree"), admin, null).andExpect(status().isOk());

        Map<String, Object> withText = block();
        withText.put("typed", "hello secret words");
        withText.put("keyNames", List.of("h", "e", "l"));
        assertThat(next(admin, withText)).isEqualTo("GO_ON");
        assertThat(count("behaviour_blocks", email)).isOne();
        assertThat(count("behaviour_profiles", email)).isOne();

        // FR-92-25: sealed, so not even the names of the numbers can be read in the table.
        for (String table : new String[] {"behaviour_blocks", "behaviour_profiles"}) {
            String numbers = jdbc.queryForObject("select numbers from " + table + " where user_id = ?", String.class, userId(email));
            assertThat(numbers).doesNotContain("holdMean").doesNotContain("hello").doesNotContain("secret");
        }
        assertThat(jdbc.queryForObject("select result from behaviour_blocks where user_id = ?", String.class, userId(email)))
                .isEqualTo("LEARNING");
        assertThat(jdbc.queryForObject("select count(*) from security_events where detail like '%hello%'", Long.class)).isZero();

        change(admin, Map.of("behaviourCheck", false), "Stopping the trial for now");
        assertThat(next(admin, block())).isEqualTo("STOP");
        assertThat(count("behaviour_blocks", email)).isOne();
    }

    @Test
    void numbersOutsideTheirRangeAreRefused() throws Exception {
        String admin = admin();
        Map<String, Object> wrong = block();
        @SuppressWarnings("unchecked")
        Map<String, Object> typing = (Map<String, Object>) wrong.get("typing");
        typing.put("holdMean", 99_999);
        perform(post(BLOCKS), admin, wrong).andExpect(status().isBadRequest());
        Map<String, Object> noScript = block();
        noScript.put("script", "LATIN");
        perform(post(BLOCKS), admin, noScript).andExpect(status().isBadRequest());
    }

    @Test
    void aSessionSendsAtMost120BlocksAnHour() throws Exception {
        String email = "bc-many-" + UUID.randomUUID() + "@example.com";
        String admin = admin(email);
        change(admin, Map.of("behaviourCheck", true), "Trying it with admins first");
        perform(post(OWN_PATH + "/agree"), admin, null).andExpect(status().isOk());
        next(admin, block());
        jdbc.update("insert into behaviour_blocks (user_id, profile_id, session_id, numbers, result, warning, learned, created_at, updated_at) "
                + "select b.user_id, b.profile_id, b.session_id, b.numbers, b.result, b.warning, b.learned, b.created_at, b.updated_at "
                + "from behaviour_blocks b cross join system_range(1, 119) where b.user_id = ?", userId(email));
        assertThat(count("behaviour_blocks", email)).isEqualTo(120);

        assertThat(next(admin, block())).isEqualTo("GO_ON");
        assertThat(count("behaviour_blocks", email)).as("thrown away").isEqualTo(120);
    }

    @Test
    void theNightlyJobDeletesOldBlocksAndTheProfilesOfPeopleItIsNoLongerOpenTo() throws Exception {
        String email = "bc-old-" + UUID.randomUUID() + "@example.com";
        String admin = admin(email);
        change(admin, Map.of("behaviourCheck", true), "Trying it with admins first");
        perform(post(OWN_PATH + "/agree"), admin, null).andExpect(status().isOk());
        next(admin, block());
        next(admin, block());
        Long userId = userId(email);
        jdbc.update("update behaviour_blocks set created_at = dateadd('DAY', -15, current_timestamp) where user_id = ?", userId);
        jdbc.update("update behaviour_profiles set updated_at = dateadd('DAY', -31, current_timestamp) where user_id = ?", userId);

        profileService.deleteOldData();
        assertThat(count("behaviour_blocks", email)).isZero();
        assertThat(count("behaviour_profiles", email)).as("still open to them, so kept").isOne();

        change(admin, Map.of("behaviourCheck", false), "Stopping the trial for now");
        profileService.deleteOldData();
        assertThat(count("behaviour_profiles", email)).as("off for 30 days (D-92-7)").isZero();
    }

    String next(String token, Map<String, Object> body) throws Exception {
        return read(perform(post(BLOCKS), token, body).andExpect(status().isOk())).get("next").asString();
    }

    long count(String table, String email) {
        return jdbc.queryForObject("select count(*) from " + table + " where user_id = ?", Long.class, userId(email));
    }

    /** About 20 summary numbers of one block of typing and mouse use; no letters, keys or positions. */
    static Map<String, Object> block() {
        Map<String, Object> typing = new HashMap<>();
        typing.put("keys", 100);
        typing.put("holdMean", 95.0);
        typing.put("holdSd", 20.0);
        typing.put("holdMedian", 92.0);
        typing.put("flightMean", 160.0);
        typing.put("flightSd", 60.0);
        typing.put("flightP10", 80.0);
        typing.put("flightMedian", 150.0);
        typing.put("flightP90", 260.0);
        typing.put("pauseRate", 0.04);
        typing.put("backspaceRate", 0.06);
        Map<String, Object> mouse = new HashMap<>();
        mouse.put("moves", 240);
        mouse.put("speedMean", 0.8);
        mouse.put("speedSd", 0.3);
        mouse.put("straightness", 0.85);
        mouse.put("clicks", 6);
        mouse.put("clickHoldMean", 110.0);
        mouse.put("prePauseMean", 420.0);
        Map<String, Object> block = new HashMap<>();
        block.put("script", "OTHER");
        block.put("typing", typing);
        block.put("mouse", mouse);
        return block;
    }
}
