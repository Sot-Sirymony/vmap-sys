-- V67 (GW-FR-02, GW-FR-03, D-67-2): a captured verse may point to its WEB text. Both null for a typed reference.
ALTER TABLE verses ADD COLUMN chapter INTEGER;
ALTER TABLE verses ADD COLUMN verse_number INTEGER;
CREATE INDEX idx_verses_location ON verses (chapter, verse_number);
