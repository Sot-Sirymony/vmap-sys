-- V118 (FR-118-18 to FR-118-28): why a reminder did not arrive, since when a device takes no notifications, a pause,
-- and what the page behind "Fewer or no reminders" did. No title, text or address.
ALTER TABLE reminder_sends ADD COLUMN reason VARCHAR(20);
ALTER TABLE push_devices ADD COLUMN stopped_at TIMESTAMP WITH TIME ZONE;
-- The day the reminders start again.
ALTER TABLE app_users ADD COLUMN reminders_paused_until DATE;
-- Which message the link stood in (empty in links sent before V118) and what the person chose.
ALTER TABLE reminder_links ADD COLUMN message_kind VARCHAR(10);
ALTER TABLE reminder_links ADD COLUMN choice VARCHAR(10);
