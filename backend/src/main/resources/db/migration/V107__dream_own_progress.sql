-- V38.6: a dream's own progress, typed by the user. It counts only while the
-- dream has no active goals; with goals, its progress is the average of theirs.
ALTER TABLE dreams ADD COLUMN progress_percent NUMERIC(5, 2) NOT NULL DEFAULT 0;

-- V38.6: with children, progress always follows them; the manual override no
-- longer freezes it. Bring every step with active tasks, then every goal with
-- active steps, back to its children's average. Items with no children keep
-- their value, which the user may now type.
UPDATE vision_steps s
SET progress_percent = (
    SELECT ROUND(AVG(t.progress_percent), 2) FROM task_items t
    WHERE t.step_id = s.id AND t.archived = FALSE)
WHERE EXISTS (SELECT 1 FROM task_items t WHERE t.step_id = s.id AND t.archived = FALSE);

UPDATE goals g
SET progress_percent = (
    SELECT ROUND(AVG(s.progress_percent), 2) FROM vision_steps s
    WHERE s.goal_id = g.id AND s.archived = FALSE)
WHERE EXISTS (SELECT 1 FROM vision_steps s WHERE s.goal_id = g.id AND s.archived = FALSE);
