-- V66 (D-66-11, GS-FR-15, BR-05): scores on today's top 3. Task diligence % = right-thing tasks finished
-- divided by right-thing tasks, Monday to Sunday.
ALTER TABLE daily_focus ADD COLUMN right_thing BOOLEAN;
ALTER TABLE daily_focus ADD COLUMN quality INTEGER;
ALTER TABLE daily_focus ADD COLUMN finished BOOLEAN;
ALTER TABLE daily_focus ADD CONSTRAINT ck_daily_focus_quality CHECK (quality IS NULL OR quality BETWEEN 1 AND 5);
