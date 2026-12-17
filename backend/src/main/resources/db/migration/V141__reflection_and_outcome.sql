-- V67 (GW-FR-09): "What happened?" in the evening reflection. (GW-FR-08): a resolved conflict's outcome.
ALTER TABLE daily_entries ADD COLUMN what_happened VARCHAR(2000);
ALTER TABLE relationship_entries ADD COLUMN outcome VARCHAR(2000);
