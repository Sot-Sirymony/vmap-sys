-- V126.1 (BRD V126.1.0): the choice is now between the full sidebar and its icons. NULL means never chosen,
-- so a small screen still starts with icons. FALSE was mostly the V183 default, not a choice, and is cleared.
ALTER TABLE app_users ALTER COLUMN sidebar_hidden DROP NOT NULL;
ALTER TABLE app_users ALTER COLUMN sidebar_hidden DROP DEFAULT;
UPDATE app_users SET sidebar_hidden = NULL WHERE sidebar_hidden = FALSE;
