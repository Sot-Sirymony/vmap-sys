-- V90 (FR-90-12): many changes to a plan, approved once and saved in the
-- background, each item on its own. batch_key is random and is the id the app
-- and Claude see; it is also connector_changes.batch_id of every change made.
CREATE TABLE plan_batches (
    id                 BIGSERIAL PRIMARY KEY,
    batch_key          VARCHAR(40)              NOT NULL UNIQUE,
    user_id            BIGINT                   NOT NULL REFERENCES app_users (id) ON DELETE CASCADE,
    source             VARCHAR(10)              NOT NULL,
    grant_id           BIGINT,
    request_id         VARCHAR(80),
    conversation_id    BIGINT                   REFERENCES ai_conversations (id) ON DELETE SET NULL,
    message_id         BIGINT,
    title              VARCHAR(300)             NOT NULL,
    language           VARCHAR(5)               NOT NULL DEFAULT 'en',
    page               VARCHAR(30),
    state              VARCHAR(12)              NOT NULL,
    expires_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    approved_at        TIMESTAMP WITH TIME ZONE,
    started_at         TIMESTAMP WITH TIME ZONE,
    finished_at        TIMESTAMP WITH TIME ZONE,
    -- FR-90-25, FR-90-27: the end message and the device notification, sent once for each run.
    told_at            TIMESTAMP WITH TIME ZONE,
    summary_message_id BIGINT,
    runs               INT                      NOT NULL DEFAULT 0,
    watched_at         TIMESTAMP WITH TIME ZONE,
    undone_at          TIMESTAMP WITH TIME ZONE,
    created_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_plan_batches_source CHECK (source IN ('ASSISTANT', 'CONNECTOR')),
    CONSTRAINT ck_plan_batches_state
        CHECK (state IN ('PLANNED', 'QUEUED', 'RUNNING', 'DONE', 'PARTLY_DONE', 'CANCELLED', 'EXPIRED')),
    CONSTRAINT uq_plan_batches_request UNIQUE (user_id, request_id)
);
CREATE INDEX plan_batches_user ON plan_batches (user_id, created_at DESC);
CREATE INDEX plan_batches_state ON plan_batches (state);
CREATE INDEX plan_batches_message ON plan_batches (conversation_id, message_id);

-- FR-90-13 to FR-90-23: one change each, claimed with a token and a lease, so a
-- restart or a second server never saves an item twice.
CREATE TABLE plan_batch_items (
    id            BIGSERIAL PRIMARY KEY,
    batch_id      BIGINT                   NOT NULL REFERENCES plan_batches (id) ON DELETE CASCADE,
    row_no        INT                      NOT NULL,
    ref           VARCHAR(80),
    -- The rows this one needs first, as ",3,7,".
    depends_on    VARCHAR(1000)            NOT NULL DEFAULT '',
    -- Items of one lane run one after another; an exclusive item runs alone.
    lane          VARCHAR(80)              NOT NULL,
    exclusive     BOOLEAN                  NOT NULL DEFAULT FALSE,
    tool          VARCHAR(40)              NOT NULL,
    kind          VARCHAR(30)              NOT NULL,
    action        VARCHAR(10)              NOT NULL,
    input         TEXT                     NOT NULL,
    -- What the table shows: the title, the parent and each field's old and new value.
    shown         TEXT                     NOT NULL,
    -- For an edit: the values the changed fields had when the person approved (FR-90-10).
    base          TEXT,
    state         VARCHAR(10)              NOT NULL,
    tries         INT                      NOT NULL DEFAULT 0,
    next_try_at   TIMESTAMP WITH TIME ZONE,
    claim_token   VARCHAR(40),
    lease_until   TIMESTAMP WITH TIME ZONE,
    failure_kind  VARCHAR(12),
    message       VARCHAR(1000),
    result_code   VARCHAR(20),
    result_id     BIGINT,
    result_path   VARCHAR(200),
    change_id     BIGINT,
    request_id    VARCHAR(80)              NOT NULL,
    started_at    TIMESTAMP WITH TIME ZONE,
    finished_at   TIMESTAMP WITH TIME ZONE,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_plan_batch_items_row UNIQUE (batch_id, row_no),
    CONSTRAINT ck_plan_batch_items_state CHECK (state IN
        ('READY', 'WAITING', 'RUNNING', 'RETRYING', 'DONE', 'SKIPPED', 'FAILED', 'UNTICKED', 'CANCELLED')),
    CONSTRAINT ck_plan_batch_items_failure CHECK (failure_kind IN
        ('TEMPORARY', 'FIX_INPUT', 'NOT_ALLOWED', 'NOT_FOUND', 'CHANGED'))
);

-- FR-90-17, FR-90-30: which request made a change; one request may change several records.
ALTER TABLE connector_changes ADD COLUMN request_id VARCHAR(80);
CREATE INDEX connector_changes_request ON connector_changes (user_id, request_id);

-- FR-90-30: the first answer to a request id, given again for 24 hours. Then the row is deleted.
CREATE TABLE connector_requests (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT                   NOT NULL REFERENCES app_users (id) ON DELETE CASCADE,
    request_id VARCHAR(80)              NOT NULL,
    tool       VARCHAR(40)              NOT NULL,
    answer     TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_connector_requests UNIQUE (user_id, request_id)
);

-- FR-90-01: a change that went into a batch instead of its own card.
ALTER TABLE assistant_tool_calls DROP CONSTRAINT ck_assistant_tool_calls_status;
ALTER TABLE assistant_tool_calls ADD CONSTRAINT ck_assistant_tool_calls_status
    CHECK (status IN ('RAN', 'REFUSED', 'PENDING', 'APPROVED', 'DECLINED', 'EXPIRED', 'BATCHED'));
