-- V79 (FR-79-01, D-79-1): a strength or gap can be added in one line and its
-- real example written later. Existing examples are kept as they are.
ALTER TABLE self_assessment_items ALTER COLUMN evidence DROP NOT NULL;
