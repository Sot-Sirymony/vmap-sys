-- V102.1 (FR-102.1-06): each plan record says for itself whether it is shown or hidden.
-- Every existing row starts shown.
ALTER TABLE vision_areas ADD COLUMN hidden BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE dreams       ADD COLUMN hidden BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE goals        ADD COLUMN hidden BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE vision_steps ADD COLUMN hidden BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE task_items   ADD COLUMN hidden BOOLEAN NOT NULL DEFAULT FALSE;
