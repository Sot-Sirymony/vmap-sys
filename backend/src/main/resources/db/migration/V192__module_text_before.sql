-- BRD V119 (D-119-2, FR-119-10, NFR-119-02): the module text from before the last save, and a number that
-- tells two people editing the same text apart. Existing rows keep their text; nothing came before them yet.
ALTER TABLE learning_module_content ADD COLUMN text_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE learning_module_content ADD COLUMN changed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE learning_module_content ADD COLUMN changed_by_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL;
ALTER TABLE learning_module_content ADD COLUMN previous_title VARCHAR(160);
ALTER TABLE learning_module_content ADD COLUMN previous_summary VARCHAR(600);
ALTER TABLE learning_module_content ADD COLUMN previous_guidance VARCHAR(3000);
ALTER TABLE learning_module_content ADD COLUMN previous_exercise_instructions VARCHAR(1000);
ALTER TABLE learning_module_content ADD COLUMN previous_fields_json VARCHAR(2000);
