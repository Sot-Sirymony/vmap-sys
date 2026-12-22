-- V82 (FR-82-20): an item whose stage 1 answer was started from a Boil it down belief
-- (an Inherited or Not sure belief linked to it). Cleared when the user answers it.
ALTER TABLE streamline_items ADD COLUMN from_ground BOOLEAN NOT NULL DEFAULT FALSE;
