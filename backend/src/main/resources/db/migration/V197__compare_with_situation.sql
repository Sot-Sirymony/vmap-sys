-- V134 phase 3 (FR-134-16 to FR-134-24): a dream compared with the current situation.
-- Null means that the person was not asked yet whether the dream is about work or study (D-134-1).
ALTER TABLE dreams ADD COLUMN about_work BOOLEAN;

ALTER TABLE self_assessment_items ADD COLUMN level VARCHAR(20);
ALTER TABLE self_assessment_items ADD COLUMN top_gap BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE self_assessment_items ADD COLUMN action_step_id BIGINT REFERENCES vision_steps(id) ON DELETE SET NULL;
ALTER TABLE self_assessment_items ADD COLUMN action_task_id BIGINT REFERENCES task_items(id) ON DELETE SET NULL;
ALTER TABLE self_assessment_items ADD COLUMN linked_helper_id BIGINT REFERENCES helpers(id) ON DELETE SET NULL;
-- True when the cover names a partner or helper that was already there, so removing the cover never archives it.
ALTER TABLE self_assessment_items ADD COLUMN cover_existing BOOLEAN NOT NULL DEFAULT FALSE;
