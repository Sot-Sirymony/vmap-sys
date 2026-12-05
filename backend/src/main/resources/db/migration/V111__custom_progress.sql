-- V38.13: a dream, goal or step may keep a custom progress even when it has
-- children. While progress_custom is TRUE the typed progress_percent is used
-- instead of the children's average; turning it off works it out again.
ALTER TABLE dreams ADD COLUMN progress_custom BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE goals ADD COLUMN progress_custom BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE vision_steps ADD COLUMN progress_custom BOOLEAN NOT NULL DEFAULT FALSE;
