-- V107 (BRD V107.0.0, FR-107-14, D-107-2): the task a private entry led to. The link stands on the entry only,
-- so the task shows nothing of where it came from (FR-107-15). A task deleted for good leaves the entry as it was.
ALTER TABLE setback_attempts ADD COLUMN task_id BIGINT REFERENCES task_items(id) ON DELETE SET NULL;
ALTER TABLE criticism_entries ADD COLUMN task_id BIGINT REFERENCES task_items(id) ON DELETE SET NULL;
ALTER TABLE chain_week_actions ADD COLUMN task_id BIGINT REFERENCES task_items(id) ON DELETE SET NULL;
ALTER TABLE fear_entries ADD COLUMN task_id BIGINT REFERENCES task_items(id) ON DELETE SET NULL;

CREATE INDEX idx_setback_attempts_task ON setback_attempts(task_id);
CREATE INDEX idx_criticism_entries_task ON criticism_entries(task_id);
CREATE INDEX idx_chain_week_actions_task ON chain_week_actions(task_id);
CREATE INDEX idx_fear_entries_task ON fear_entries(task_id);
