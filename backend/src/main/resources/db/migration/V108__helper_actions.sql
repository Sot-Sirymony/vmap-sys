-- V38.9: a helper on an obstacle can get one action, a task or a step, made
-- from the obstacle. The help status follows that action's status: added →
-- Asked, In progress → Helping, Completed → Done. action_status_seen is the
-- action status last applied, so a help status set by hand stays until the
-- action moves again.
ALTER TABLE obstacle_helpers ADD COLUMN action_task_id BIGINT REFERENCES task_items(id) ON DELETE SET NULL;
ALTER TABLE obstacle_helpers ADD COLUMN action_step_id BIGINT REFERENCES vision_steps(id) ON DELETE SET NULL;
ALTER TABLE obstacle_helpers ADD COLUMN action_status_seen VARCHAR(20);

CREATE INDEX idx_obstacle_helpers_action_task ON obstacle_helpers (action_task_id);
CREATE INDEX idx_obstacle_helpers_action_step ON obstacle_helpers (action_step_id);
