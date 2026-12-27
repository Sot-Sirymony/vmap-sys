-- BRD V106: the answer to a request for help.

-- D-106-3: a person who cannot help stays on the obstacle, so nobody asks them again.
ALTER TABLE obstacle_helpers DROP CONSTRAINT ck_obstacle_helpers_status;
ALTER TABLE obstacle_helpers ADD CONSTRAINT ck_obstacle_helpers_status
    CHECK (help_status IN ('TO_ASK', 'ASKED', 'HELPING', 'DONE', 'CANNOT_HELP'));

-- FR-106-04: "Not now" on a request that was asked without a message keeps its new date here.
ALTER TABLE obstacle_helpers ADD COLUMN follow_up_date DATE;

-- FR-106-16: a sent message has a follow-up date unless "No follow-up" was chosen.
ALTER TABLE communication_messages ADD COLUMN no_follow_up BOOLEAN NOT NULL DEFAULT FALSE;
