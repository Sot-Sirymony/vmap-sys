-- V82 (FR-82-30): AI suggestions for Boil it down are saved like a stage's, as stage 0.
ALTER TABLE streamline_suggestion_sets DROP CONSTRAINT ck_streamline_suggestion_sets_stage;
ALTER TABLE streamline_suggestion_sets ADD CONSTRAINT ck_streamline_suggestion_sets_stage CHECK (stage BETWEEN 0 AND 5);
