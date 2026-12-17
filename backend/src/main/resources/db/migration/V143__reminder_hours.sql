-- V67 (GW-FR-13, D-67-7): the user's own reminder hours, 0 to 23 in their time zone. Null = the server default.
ALTER TABLE app_users ADD COLUMN reminder_morning_hour INTEGER;
ALTER TABLE app_users ADD COLUMN reminder_evening_hour INTEGER;
