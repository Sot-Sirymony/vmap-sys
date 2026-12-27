-- V108 (BRD 108, FR-108-33): what one Excel import added, so it can be undone
-- for 7 days from the Import page. added_items holds ids only, never plan
-- text. Rows older than the 7 days are deleted at the person's next import.
CREATE TABLE excel_imports (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT                   NOT NULL REFERENCES app_users (id) ON DELETE CASCADE,
    file_name    VARCHAR(255)             NOT NULL,
    imported_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    record_count INT                      NOT NULL,
    added_items  TEXT                     NOT NULL,
    undone_at    TIMESTAMP WITH TIME ZONE
);
CREATE INDEX idx_excel_imports_user ON excel_imports (user_id, imported_at DESC);
