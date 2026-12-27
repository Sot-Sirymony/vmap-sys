-- V111 (FR-111-01, FR-111-02): one time zone for each person. Where the zone of
-- the Daily Log and the zone of the reminders differ, the reminder zone stays,
-- because it is the only one the person could see. No date in a plan changes.
UPDATE app_users SET time_zone = reminder_time_zone WHERE reminder_time_zone IS NOT NULL;
UPDATE app_users SET reminder_time_zone = time_zone WHERE reminder_time_zone IS NULL AND time_zone IS NOT NULL;
