-- V77 (BRD V77.0.0, FR-77-12, D-77-4): the user's sidebar choices (hidden groups and links, pinned links,
-- signals switched off), saved to the account so phone and desktop match. JSON text; null means the default.
ALTER TABLE app_users ADD COLUMN sidebar_preferences TEXT;
