-- V72.1 (BRD V72.1.0): start dates on dreams, goals and steps, and undo and
-- previews for changes made through the Claude connector.

-- FR-72.1-34: an optional start date, beside the target date.
ALTER TABLE dreams ADD COLUMN start_date DATE;
ALTER TABLE goals ADD COLUMN start_date DATE;
ALTER TABLE vision_steps ADD COLUMN start_date DATE;

-- FR-72.1-33: what each change set, so it can be undone (FR-72.1-27).
ALTER TABLE connector_changes ADD COLUMN before_values TEXT;
ALTER TABLE connector_changes ADD COLUMN after_values TEXT;
ALTER TABLE connector_changes ADD COLUMN batch_id VARCHAR(40);
ALTER TABLE connector_changes ADD COLUMN undone_at TIMESTAMP WITH TIME ZONE;
CREATE INDEX connector_changes_batch ON connector_changes (batch_id);

-- FR-72.1-13: a timeline preview kept for 30 minutes until it is applied.
CREATE TABLE connector_previews (
    id           BIGSERIAL                 PRIMARY KEY,
    preview_key  VARCHAR(40)               NOT NULL UNIQUE,
    user_id      BIGINT                    NOT NULL REFERENCES app_users (id) ON DELETE CASCADE,
    grant_id     BIGINT                    REFERENCES oauth_grants (id) ON DELETE CASCADE,
    changes      TEXT                      NOT NULL,
    expires_at   TIMESTAMP WITH TIME ZONE  NOT NULL,
    applied_at   TIMESTAMP WITH TIME ZONE,
    created_at   TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX connector_previews_user ON connector_previews (user_id, expires_at);
