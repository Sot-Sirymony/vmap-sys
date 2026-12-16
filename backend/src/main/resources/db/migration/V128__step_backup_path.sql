-- V66 (GS-FR-06, GS-FR-07, BR-07): a backup path for each step, the sign to switch to it, which path is
-- in use, and the week (a Monday) the step is planned for.
ALTER TABLE vision_steps ADD COLUMN backup_path VARCHAR(1000);
ALTER TABLE vision_steps ADD COLUMN switch_trigger VARCHAR(500);
ALTER TABLE vision_steps ADD COLUMN active_path VARCHAR(10) NOT NULL DEFAULT 'MAIN';
ALTER TABLE vision_steps ADD COLUMN planned_week DATE;
ALTER TABLE vision_steps ADD CONSTRAINT ck_vision_steps_active_path CHECK (active_path IN ('MAIN', 'BACKUP'));
