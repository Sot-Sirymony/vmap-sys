-- V66 (BR-01, GS-FR-08): the user's own time zone, which decides "today" for the Daily Log.
-- Filled from the reminder time zone where one was set; otherwise the browser's zone is saved on first use.
ALTER TABLE app_users ADD COLUMN time_zone VARCHAR(60);
UPDATE app_users SET time_zone = reminder_time_zone WHERE reminder_time_zone IS NOT NULL;
