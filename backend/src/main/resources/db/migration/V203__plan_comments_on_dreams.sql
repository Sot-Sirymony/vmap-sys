-- V139 (FR-139-01): a person writes comments on their dreams too. A comment still stands in exactly one place.
ALTER TABLE plan_comments ADD COLUMN dream_id BIGINT REFERENCES dreams(id) ON DELETE CASCADE;
ALTER TABLE plan_comments DROP CONSTRAINT ck_plan_comments_one_place;
ALTER TABLE plan_comments ADD CONSTRAINT ck_plan_comments_one_place CHECK (
    (CASE WHEN dream_id IS NULL THEN 0 ELSE 1 END)
    + (CASE WHEN goal_id IS NULL THEN 0 ELSE 1 END)
    + (CASE WHEN step_id IS NULL THEN 0 ELSE 1 END) = 1);
CREATE INDEX idx_plan_comments_dream ON plan_comments (dream_id);
