-- V108 (BRD 108, FR-108-02, FR-108-03): a next action written in a weekly or
-- monthly review can become a task or step. The review is then the source of a
-- follow-up, and source_text keeps the line it was made from, so the review can
-- show the task beside that line.
ALTER TABLE follow_up_actions DROP CONSTRAINT ck_follow_up_actions_source;
ALTER TABLE follow_up_actions ADD CONSTRAINT ck_follow_up_actions_source
    CHECK (source_type IN ('OBSTACLE', 'OBSTACLE_HELPER', 'PARTNER', 'MESSAGE', 'CONTACT_POINT', 'REVIEW'));
ALTER TABLE follow_up_actions ADD COLUMN source_text VARCHAR(500);
