-- V69 (DC-FR-10, secondary metric): when a step last switched to its backup path, for "steps switched to
-- their backup path in the month". Null for every switch made before V69.
ALTER TABLE vision_steps ADD COLUMN path_switched_at TIMESTAMP WITH TIME ZONE;
