-- V113 (FR-113-01, D-113-2): an unfinished Build my plan draft is kept 90 days after its
-- last change, not 14. The drafts that exist now get the longer time too. Only the
-- day they go changes: the time of the last change stays. A draft that has already
-- passed its day is left for the daily clean-up.
UPDATE plan_builder_drafts
SET expires_at = expires_at + INTERVAL '76' DAY
WHERE expires_at > CURRENT_TIMESTAMP;
