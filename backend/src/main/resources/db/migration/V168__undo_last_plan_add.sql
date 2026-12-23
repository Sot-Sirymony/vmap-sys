-- V76 Phase 4 (BRD 76.0.0, FR-76-52, D-76-10): what one Add plan made and
-- changed, so it can be undone for 7 days after leaving the page. Ids, times
-- and the review rhythm it replaced only; never plan text.
ALTER TABLE plan_builder_finished_plans ADD COLUMN added_items TEXT;
ALTER TABLE plan_builder_finished_plans ADD COLUMN undone_at TIMESTAMP WITH TIME ZONE;
CREATE INDEX idx_plan_builder_finished_plans_dream ON plan_builder_finished_plans (user_id, dream_id, finished_at DESC);
