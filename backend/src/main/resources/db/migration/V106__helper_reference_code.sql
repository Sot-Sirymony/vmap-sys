-- V38.2: an optional reference code a user may give a helper, shown next to
-- its Helper ID (H-052). The form suggests one from the provider's first
-- letter and a running number (Udemy -> U01), but it can be changed or left
-- blank, so it is neither required nor unique.
ALTER TABLE helpers ADD COLUMN reference_code VARCHAR(40);
