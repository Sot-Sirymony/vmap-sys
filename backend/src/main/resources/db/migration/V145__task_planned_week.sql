-- V68 (GM-FR-02, D-68-1, BR-68-1): the week a task is planned for, stored as its Monday. Null = use the due date.
ALTER TABLE task_items ADD COLUMN planned_week DATE;
CREATE INDEX idx_task_items_user_planned_week ON task_items (user_id, planned_week);
