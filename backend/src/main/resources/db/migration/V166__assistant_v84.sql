-- V84 (FR-84-05): each paid run of the assistant's test set, for the Assistant
-- accuracy card. scores holds the score per group and per check as JSON;
-- failed holds the id and reason of each failed case. No user data is kept.
CREATE TABLE assistant_eval_runs (
    id         BIGSERIAL                PRIMARY KEY,
    model      VARCHAR(60)              NOT NULL,
    ran_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    cases      INT                      NOT NULL,
    passed     INT                      NOT NULL,
    scores     VARCHAR(4000)            NOT NULL,
    failed     TEXT,
    run_by     BIGINT                   REFERENCES app_users (id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX assistant_eval_runs_ran_at ON assistant_eval_runs (ran_at DESC);

-- FR-84-28: where each tool call came from: the chat, a page, or a weekly review.
ALTER TABLE assistant_tool_calls ADD COLUMN mode VARCHAR(10) NOT NULL DEFAULT 'CHAT';
ALTER TABLE assistant_tool_calls ADD COLUMN page VARCHAR(30);

-- FR-84-25 (D-84-8): who gets the tools: everyone, or the participants of some cohorts.
ALTER TABLE ai_settings ADD COLUMN assistant_tools_audience VARCHAR(10) NOT NULL DEFAULT 'EVERYONE';
ALTER TABLE ai_settings ADD COLUMN assistant_tools_cohorts VARCHAR(500) NOT NULL DEFAULT '';
