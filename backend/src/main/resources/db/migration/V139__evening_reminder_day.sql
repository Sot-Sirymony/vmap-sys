-- V66 (GS-FR-34): the evening reminder is sent at most once a day, apart from the morning one.
ALTER TABLE app_users ADD COLUMN last_evening_reminder_on DATE;
