-- V66 (D-66-7, GS-FR-05): a goal may carry its own life area (one of the user's Vision Areas).
-- Filled from the dream's area; existing values are not changed.
ALTER TABLE goals ADD COLUMN vision_area_id BIGINT REFERENCES vision_areas(id) ON DELETE SET NULL;
UPDATE goals SET vision_area_id = (SELECT d.vision_area_id FROM dreams d WHERE d.id = goals.dream_id);
