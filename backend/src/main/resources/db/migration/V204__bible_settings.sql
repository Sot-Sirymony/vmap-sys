-- V140 (FR-140-02, FR-140-03, FR-140-06): the YouVersion app key an admin manages in the app. One row only.
-- The key is stored encrypted (AES-GCM); only its last four characters are ever shown again.
CREATE TABLE bible_settings (
    id BIGINT PRIMARY KEY,
    khmer_version_id INTEGER NOT NULL,
    app_key_encrypted VARCHAR(1000),
    app_key_last4 VARCHAR(4),
    app_key_updated_at TIMESTAMP WITH TIME ZONE,
    app_key_updated_by BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
    last_test_at TIMESTAMP WITH TIME ZONE,
    last_test_ok BOOLEAN,
    last_test_message VARCHAR(300),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_bible_settings_single_row CHECK (id = 1)
);

-- 85 is the 2005 Khmer version on YouVersion.
INSERT INTO bible_settings (id, khmer_version_id, created_at, updated_at)
VALUES (1, 85, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
