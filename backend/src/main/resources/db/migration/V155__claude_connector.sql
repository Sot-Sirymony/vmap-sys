-- V72 (BRD 72.0.0): VMS as a Claude custom connector. Sign in with VMS (OAuth 2.1, FR-72-01 to FR-72-09) and the
-- MCP server's change log (FR-72-18). New tables only; no existing table changes. Tokens, codes, request keys and
-- client secrets are stored only as SHA-256 hashes (NFR-72-01).

-- FR-72-09, Q-72-04: one row. OFF, PILOT (only the accounts in connector_pilot_users) or ALL.
CREATE TABLE connector_settings (
    id          BIGINT                    PRIMARY KEY,
    mode        VARCHAR(10)               NOT NULL DEFAULT 'PILOT',
    updated_by  BIGINT                    REFERENCES app_users (id) ON DELETE SET NULL,
    created_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT connector_settings_single_row CHECK (id = 1),
    CONSTRAINT connector_settings_mode CHECK (mode IN ('OFF', 'PILOT', 'ALL'))
);
INSERT INTO connector_settings (id, mode) VALUES (1, 'PILOT');

-- Q-72-04: the accounts an admin lets use the connector while the mode is PILOT.
CREATE TABLE connector_pilot_users (
    user_id     BIGINT                    PRIMARY KEY REFERENCES app_users (id) ON DELETE CASCADE,
    added_by    BIGINT                    REFERENCES app_users (id) ON DELETE SET NULL,
    created_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- FR-72-02: apps that may ask to connect. Registered by the app itself (DCR) or created by an admin.
CREATE TABLE oauth_clients (
    id                  BIGSERIAL                 PRIMARY KEY,
    client_id           VARCHAR(64)               NOT NULL UNIQUE,
    client_secret_hash  VARCHAR(64),
    name                VARCHAR(120)              NOT NULL,
    -- One redirect address per line, matched exactly.
    redirect_uris       TEXT                      NOT NULL,
    registered_by       VARCHAR(10)               NOT NULL,
    disabled            BOOLEAN                   NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT oauth_clients_registered_by CHECK (registered_by IN ('DCR', 'ADMIN'))
);

-- FR-72-03, FR-72-04: one "Allow Claude?" request, from the authorize call to the code exchange.
CREATE TABLE oauth_authorization_requests (
    id                BIGSERIAL                 PRIMARY KEY,
    request_key_hash  VARCHAR(64)               NOT NULL UNIQUE,
    client_id         BIGINT                    NOT NULL REFERENCES oauth_clients (id) ON DELETE CASCADE,
    redirect_uri      VARCHAR(500)              NOT NULL,
    scopes            VARCHAR(200)              NOT NULL,
    state             VARCHAR(500),
    code_challenge    VARCHAR(128)              NOT NULL,
    expires_at        TIMESTAMP WITH TIME ZONE  NOT NULL,
    user_id           BIGINT                    REFERENCES app_users (id) ON DELETE CASCADE,
    approved_scopes   VARCHAR(200),
    code_hash         VARCHAR(64)               UNIQUE,
    code_expires_at   TIMESTAMP WITH TIME ZONE,
    code_used_at      TIMESTAMP WITH TIME ZONE,
    grant_id          BIGINT,
    created_at        TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- FR-72-07: one connected app for one user, with the scopes the user agreed to.
CREATE TABLE oauth_grants (
    id              BIGSERIAL                 PRIMARY KEY,
    user_id         BIGINT                    NOT NULL REFERENCES app_users (id) ON DELETE CASCADE,
    client_id       BIGINT                    NOT NULL REFERENCES oauth_clients (id) ON DELETE CASCADE,
    scopes          VARCHAR(200)              NOT NULL,
    last_used_at    TIMESTAMP WITH TIME ZONE,
    refresh_count   INTEGER                   NOT NULL DEFAULT 0,
    revoked_at      TIMESTAMP WITH TIME ZONE,
    revoked_reason  VARCHAR(40),
    created_at      TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX oauth_grants_user ON oauth_grants (user_id);

ALTER TABLE oauth_authorization_requests
    ADD CONSTRAINT oauth_authorization_requests_grant FOREIGN KEY (grant_id) REFERENCES oauth_grants (id) ON DELETE SET NULL;

-- FR-72-06: access tokens (15 minutes) and refresh tokens (rotated on every use).
CREATE TABLE oauth_tokens (
    id          BIGSERIAL                 PRIMARY KEY,
    grant_id    BIGINT                    NOT NULL REFERENCES oauth_grants (id) ON DELETE CASCADE,
    kind        VARCHAR(10)               NOT NULL,
    token_hash  VARCHAR(64)               NOT NULL UNIQUE,
    expires_at  TIMESTAMP WITH TIME ZONE  NOT NULL,
    used_at     TIMESTAMP WITH TIME ZONE,
    created_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT oauth_tokens_kind CHECK (kind IN ('ACCESS', 'REFRESH'))
);
CREATE INDEX oauth_tokens_grant ON oauth_tokens (grant_id);

-- FR-72-18: what a connected app changed, so the user can see it in VMS ("via Claude"). Codes, never content.
CREATE TABLE connector_changes (
    id           BIGSERIAL                 PRIMARY KEY,
    user_id      BIGINT                    NOT NULL REFERENCES app_users (id) ON DELETE CASCADE,
    grant_id     BIGINT                    REFERENCES oauth_grants (id) ON DELETE SET NULL,
    app_name     VARCHAR(120)              NOT NULL,
    tool         VARCHAR(40)               NOT NULL,
    record_kind  VARCHAR(10)               NOT NULL,
    record_id    BIGINT                    NOT NULL,
    record_code  VARCHAR(20),
    action       VARCHAR(20)               NOT NULL,
    changed_at   TIMESTAMP WITH TIME ZONE  NOT NULL,
    created_at   TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX connector_changes_user ON connector_changes (user_id, changed_at DESC);
