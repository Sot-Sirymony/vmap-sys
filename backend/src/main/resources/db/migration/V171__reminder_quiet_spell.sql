-- V87 Phase 4 (FR-87-25 to FR-87-28): when the person last opened Today, whether their reminders rest
-- during a quiet spell, and the day they start again after a visit.
ALTER TABLE app_users ADD COLUMN last_today_visit_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE app_users ADD COLUMN reminder_quiet BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE app_users ADD COLUMN reminder_restart_on DATE;

-- Visits were not kept before V87. People with reminders on start with a fresh spell, so nobody's
-- reminders stop on the day of the update without the three return messages.
UPDATE app_users SET last_today_visit_at = CURRENT_TIMESTAMP
 WHERE reminders_enabled = TRUE OR reminder_morning = TRUE OR reminder_evening = TRUE
    OR reminder_weekly_review = TRUE OR reminder_plan_week = TRUE;
