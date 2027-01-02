-- V140 (FR-140-06, FR-140-13): whether the Daily Log reads Khmer from YouVersion. Off until an admin turns it on.
ALTER TABLE bible_settings ADD COLUMN use_for_khmer BOOLEAN NOT NULL DEFAULT FALSE;
