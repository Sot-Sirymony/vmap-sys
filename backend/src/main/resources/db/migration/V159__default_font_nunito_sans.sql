-- V77.1 (BRD V77.1.0, D-77.1-5, FR-77.1-13): Nunito Sans is the default typeface (DESIGN.md).
--
-- SYSTEM was the default since V18, and an account that picked "System default"
-- cannot be told apart from one that never opened the control. So every SYSTEM
-- account moves to Nunito Sans once, as V93 moved the interface style; anyone
-- who prefers the device font picks "System default" again in Appearance, and
-- that choice is kept from then on. Every other font choice is untouched.
ALTER TABLE app_users ALTER COLUMN font_family SET DEFAULT 'NUNITO_SANS';

UPDATE app_users SET font_family = 'NUNITO_SANS' WHERE font_family = 'SYSTEM';
