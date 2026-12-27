-- V127 (FR-127-02): a new account starts in Light, not in the device's colour mode.
-- Only the column defaults change. No row is rewritten: an account that already
-- holds SYSTEM or DARK keeps it (D-127-2).
ALTER TABLE app_users ALTER COLUMN theme_mode SET DEFAULT 'LIGHT';
ALTER TABLE app_users ALTER COLUMN theme_preset SET DEFAULT 'FLUENT_LIGHT';
