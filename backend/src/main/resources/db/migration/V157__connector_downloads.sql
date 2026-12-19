-- V73 (BRD V73.0.0, FR-73-29 to 31): one-time download links for files Claude
-- makes for the person (the Excel export, a saved report's PDF or workbook).
-- The file waits on the server's disk for 10 minutes; the link is a random
-- 256-bit token kept only as its SHA-256 hash, and works once.
CREATE TABLE connector_downloads (
    id            BIGSERIAL                 PRIMARY KEY,
    user_id       BIGINT                    NOT NULL REFERENCES app_users (id) ON DELETE CASCADE,
    token_hash    VARCHAR(64)               NOT NULL UNIQUE,
    file_name     VARCHAR(200)              NOT NULL,
    content_type  VARCHAR(120)              NOT NULL,
    file_path     VARCHAR(500)              NOT NULL,
    expires_at    TIMESTAMP WITH TIME ZONE  NOT NULL,
    used_at       TIMESTAMP WITH TIME ZONE,
    created_at    TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX connector_downloads_user ON connector_downloads (user_id, created_at);
