-- V40 (BRD 40.0.0, D-40-11, section 6): what happens to the Get help
-- assistant's answers. One row per call, per answer shown or answered with
-- questions, per suggestion used, edited or dismissed, and per rule failure.
-- Counts only, never text (GA-NFR-04). user_id is a plain column: a deleted
-- account only loses its link (AccountService). limit_key carries the obstacle
-- or the dialog run, for the call limit (GA-NFR-02).
CREATE TABLE get_help_ai_events (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT,
    mode VARCHAR(20) NOT NULL,
    event VARCHAR(16) NOT NULL,
    rule VARCHAR(8),
    limit_key VARCHAR(80),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_get_help_ai_events_created ON get_help_ai_events (created_at);
CREATE INDEX idx_get_help_ai_events_limit ON get_help_ai_events (user_id, mode, limit_key, created_at);
