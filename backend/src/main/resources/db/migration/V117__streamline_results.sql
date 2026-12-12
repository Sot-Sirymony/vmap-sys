-- V45 (BRD 45.0.0): Streamline impact and a closer fit to the method.

-- FR-45-01 (BR-45-01): where a review was started from. Reviews started before
-- V45 keep NULL and are shown as "Not recorded".
ALTER TABLE streamline_reviews ADD COLUMN origin VARCHAR(20);
ALTER TABLE streamline_reviews ADD COLUMN origin_rule VARCHAR(30);
ALTER TABLE streamline_reviews ADD CONSTRAINT ck_streamline_reviews_origin
    CHECK (origin IS NULL OR origin IN ('PLAN', 'RULE', 'AI_PICK', 'NUDGE', 'MONTHLY_REVIEW', 'OTHER'));

-- FR-45-06 (BR-45-03): the requirement owner is a role or an organisation,
-- not a named person. Treated like "Not sure" in stage 2.
ALTER TABLE streamline_items ADD COLUMN owner_unnamed BOOLEAN NOT NULL DEFAULT FALSE;

-- FR-45-02 (BR-45-02): the result of a completed review, fixed 90 days after
-- it was completed. One row per review; the job is safe to run twice.
CREATE TABLE streamline_review_results (
    id BIGSERIAL PRIMARY KEY,
    review_id BIGINT NOT NULL UNIQUE REFERENCES streamline_reviews(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    snapshot_date DATE NOT NULL,
    cut_count INT NOT NULL,
    brought_back_count INT NOT NULL,
    hours_removed NUMERIC(10, 2) NOT NULL,
    baseline_cycle_days NUMERIC(10, 1),
    actual_cycle_days NUMERIC(10, 1),
    finished_tasks INT NOT NULL,
    active_automations INT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_streamline_review_results_user ON streamline_review_results(user_id);

-- FR-45-05 (Q-45-3): the product owner's aggregate report. Admins have every
-- permission in code as well (D-23-2).
INSERT INTO role_permissions (role_key, permission) VALUES ('ADMIN', 'VIEW_STREAMLINE_REPORT');
