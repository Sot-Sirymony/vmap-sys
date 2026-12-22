-- V83 (D-83-5, FR-83-15): what the in-app assistant may do for each person,
-- separate from Connected apps. No row means the defaults: see the plan, and
-- add and change items (each change only after approval in the chat).
CREATE TABLE assistant_permissions (
    user_id    BIGINT                   PRIMARY KEY REFERENCES app_users (id) ON DELETE CASCADE,
    scopes     VARCHAR(200)             NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- FR-83-29: each tool the assistant used, kept 90 days. The result text is never
-- kept; a change waiting for approval keeps its tool input until it is answered.
CREATE TABLE assistant_tool_calls (
    id              BIGSERIAL                PRIMARY KEY,
    user_id         BIGINT                   NOT NULL REFERENCES app_users (id) ON DELETE CASCADE,
    conversation_id BIGINT                   REFERENCES ai_conversations (id) ON DELETE SET NULL,
    message_id      BIGINT,
    root_message_id BIGINT,
    tool            VARCHAR(40)              NOT NULL,
    tool_group      VARCHAR(20)              NOT NULL,
    status          VARCHAR(10)              NOT NULL,
    pause_number    INT                      NOT NULL DEFAULT 0,
    summary         VARCHAR(1000),
    pending_input   TEXT,
    preview         TEXT,
    decline_reason  VARCHAR(300),
    change_id       BIGINT,
    started_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    finished_at     TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_assistant_tool_calls_status
        CHECK (status IN ('RAN', 'REFUSED', 'PENDING', 'APPROVED', 'DECLINED', 'EXPIRED'))
);
CREATE INDEX assistant_tool_calls_user ON assistant_tool_calls (user_id, started_at DESC);
CREATE INDEX assistant_tool_calls_message ON assistant_tool_calls (message_id);

-- FR-83-12: a change the assistant made names the conversation and reply it came from.
ALTER TABLE connector_changes ADD COLUMN conversation_id BIGINT;
ALTER TABLE connector_changes ADD COLUMN message_id BIGINT;

-- FR-83-25, FR-83-26: the admin switch (off by default) and the tool groups it allows.
ALTER TABLE ai_settings ADD COLUMN assistant_tools_on BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE ai_settings ADD COLUMN assistant_tool_groups VARCHAR(200) NOT NULL
    DEFAULT 'PLAN_READ,PLAN_CHANGES,TODAY,RECORDS,INSIGHTS,ARCHIVE';
