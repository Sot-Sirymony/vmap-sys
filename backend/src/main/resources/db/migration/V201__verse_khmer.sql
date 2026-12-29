-- V136 (FR-136-10): the Khmer translation a person kept with a saved verse. All empty means none; the originals stay.
ALTER TABLE verses ADD COLUMN km_verse_text VARCHAR(4000);
ALTER TABLE verses ADD COLUMN km_own_words VARCHAR(4000);
ALTER TABLE verses ADD COLUMN km_why_matters VARCHAR(4000);
ALTER TABLE verses ADD COLUMN km_edited BOOLEAN;
-- Which English the translation was made from, so a later change of the English is seen (FR-136-13).
ALTER TABLE verses ADD COLUMN km_source VARCHAR(64);
