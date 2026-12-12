-- V46 (BRD 46.0.0): Streamline user experience.

-- FR-46-04 (BR-46-04): a review started by mistake and left untouched can be
-- cancelled. Cancelled is a status, not a deletion (BR-12): the row is kept,
-- but it leaves the lists, the cards and the counts.
ALTER TABLE streamline_reviews DROP CONSTRAINT ck_streamline_reviews_status;
ALTER TABLE streamline_reviews ADD CONSTRAINT ck_streamline_reviews_status
    CHECK (status IN ('OPEN', 'COMPLETED', 'ABANDONED', 'CANCELLED'));

-- FR-46-20 (BR-46-13): how often "Done, next stage" was refused because items
-- were left, for the counts-only report (KPI-04).
ALTER TABLE streamline_reviews ADD COLUMN refused_completions INT NOT NULL DEFAULT 0;
