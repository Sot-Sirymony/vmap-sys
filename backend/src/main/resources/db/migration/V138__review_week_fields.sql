-- V66 (D-66-12, GS-FR-30, GS-FR-34): the weekly review's week, top verse and next week's focus; and separate
-- morning, evening and weekly review reminders, off by default.
ALTER TABLE reviews ADD COLUMN week_start DATE;
ALTER TABLE reviews ADD COLUMN top_verse_id BIGINT REFERENCES verses(id) ON DELETE SET NULL;
ALTER TABLE reviews ADD COLUMN next_week_focus VARCHAR(2000);

ALTER TABLE app_users ADD COLUMN reminder_morning BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE app_users ADD COLUMN reminder_evening BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE app_users ADD COLUMN reminder_weekly_review BOOLEAN NOT NULL DEFAULT FALSE;
