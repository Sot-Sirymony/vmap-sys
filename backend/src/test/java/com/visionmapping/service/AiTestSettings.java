package com.visionmapping.service;

import com.visionmapping.service.support.SecretCipher;
import org.springframework.jdbc.core.JdbcTemplate;

/** V134: switches AI on for a flow test with a made-up key; the client itself is a mock there. */
public final class AiTestSettings {

    private AiTestSettings() {
    }

    public static void turnOn(JdbcTemplate jdbc, SecretCipher cipher) {
        jdbc.update("update ai_settings set enabled = true, monthly_budget_usd = 1000, daily_message_limit = 50, api_key_encrypted = ?",
                cipher.encrypt("sk-ant-api03-test-key-0000000000wxyz"));
    }
}
