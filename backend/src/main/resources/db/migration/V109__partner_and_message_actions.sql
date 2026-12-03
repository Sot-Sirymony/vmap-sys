-- V38.10: a partner or a communication message can get one action, a task or
-- a step, to act on it. The partner status follows its action (In progress →
-- Contacted from To Contact; Completed → Active from To Contact, Contacted or
-- Waiting). A message follows its action once it is Completed (Draft → Sent,
-- Sent → Followed Up). action_status_seen is the action status last applied,
-- so a status set by hand stays until the action moves again.
ALTER TABLE partners ADD COLUMN action_task_id BIGINT REFERENCES task_items(id) ON DELETE SET NULL;
ALTER TABLE partners ADD COLUMN action_step_id BIGINT REFERENCES vision_steps(id) ON DELETE SET NULL;
ALTER TABLE partners ADD COLUMN action_status_seen VARCHAR(20);
CREATE INDEX idx_partners_action_task ON partners (action_task_id);
CREATE INDEX idx_partners_action_step ON partners (action_step_id);

ALTER TABLE communication_messages ADD COLUMN action_task_id BIGINT REFERENCES task_items(id) ON DELETE SET NULL;
ALTER TABLE communication_messages ADD COLUMN action_step_id BIGINT REFERENCES vision_steps(id) ON DELETE SET NULL;
ALTER TABLE communication_messages ADD COLUMN action_status_seen VARCHAR(20);
CREATE INDEX idx_communication_messages_action_task ON communication_messages (action_task_id);
CREATE INDEX idx_communication_messages_action_step ON communication_messages (action_step_id);
