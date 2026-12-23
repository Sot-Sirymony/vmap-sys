-- V87 Phase 6 (FR-87-32, FR-87-33): how many links of a sent reminder were used, and which channel a link went out on.
ALTER TABLE reminder_sends ADD COLUMN actions_used INTEGER NOT NULL DEFAULT 0;
ALTER TABLE reminder_links ADD COLUMN channel VARCHAR(10) NOT NULL DEFAULT 'EMAIL';
