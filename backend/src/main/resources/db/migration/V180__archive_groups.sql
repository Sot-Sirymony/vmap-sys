-- V102 (BRD V102.0.0, FR-102-01, FR-102-07): Restore brings back what was archived together.
--
-- archive_group marks the records one action archived: "GOAL:12:<32 hex digits>" names the record that was archived
-- and a random part, new for every archive. status_before_archive keeps the status a vision area or dream had.
-- Only optional columns: existing rows stay empty and no data is changed. Records archived before V102 have no mark.
ALTER TABLE vision_areas ADD COLUMN archive_group VARCHAR(80);
ALTER TABLE dreams ADD COLUMN archive_group VARCHAR(80);
ALTER TABLE goals ADD COLUMN archive_group VARCHAR(80);
ALTER TABLE vision_steps ADD COLUMN archive_group VARCHAR(80);
ALTER TABLE task_items ADD COLUMN archive_group VARCHAR(80);
ALTER TABLE partners ADD COLUMN archive_group VARCHAR(80);

ALTER TABLE vision_areas ADD COLUMN status_before_archive VARCHAR(40);
ALTER TABLE dreams ADD COLUMN status_before_archive VARCHAR(40);
