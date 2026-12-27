-- V126 (BRD V126.0.0, FR-126-10, FR-126-11): whether the person hid the sidebar on computer screens.
-- Kept apart from sidebar_preferences, which Customise sidebar rewrites whole (FR-126-17).
ALTER TABLE app_users ADD COLUMN sidebar_hidden BOOLEAN NOT NULL DEFAULT FALSE;
