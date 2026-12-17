-- V68 (GM-FR-12): the Monday "Plan your week" reminder, off by default, sent at most once a day (BR-67-7).
ALTER TABLE app_users ADD COLUMN reminder_plan_week BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE app_users ADD COLUMN last_plan_week_reminder_on DATE;
