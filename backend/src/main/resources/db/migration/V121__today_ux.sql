-- V52 (BRD 52.0.0, FR-52-22, A-02): when a step was completed, so Today can
-- show the steps finished on a day under "Done today". Tasks already have
-- completed_at. Not backfilled: steps completed before V52 stay empty (R-05).
ALTER TABLE vision_steps ADD COLUMN completed_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX idx_vision_steps_user_completed_at ON vision_steps (user_id, completed_at);
CREATE INDEX idx_task_items_user_completed_at ON task_items (user_id, completed_at);

-- V52 (FR-52-14): a check-in note can be saved before (or without) a score.
ALTER TABLE attitude_checkins ALTER COLUMN score DROP NOT NULL;
