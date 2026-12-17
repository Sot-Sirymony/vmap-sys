-- V67 (GW-FR-15, D-67-8): Hide the wisdom tools, off by default. The View growth metrics permission (D-67-4) is
-- defined in code and given to no role row; the Admin role holds every permission in code (D-23-2).
ALTER TABLE app_users ADD COLUMN hide_wisdom BOOLEAN NOT NULL DEFAULT FALSE;
