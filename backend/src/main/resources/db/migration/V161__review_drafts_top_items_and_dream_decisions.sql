-- V81 (BRD V81.0.0, phase 2): weekly and monthly reviews made short.

-- FR-81-06: a weekly or monthly review can be saved unfinished. A draft does
-- not clear a due review and is not counted in Growth metrics. Existing
-- reviews are all finished.
ALTER TABLE reviews ADD COLUMN draft BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX reviews_user_type_draft ON reviews (user_id, review_type, draft);

-- FR-81-03: up to three open tasks or steps chosen as next period's top three.
-- Exactly one of task_id and step_id is set.
CREATE TABLE review_top_items (
    id          BIGSERIAL                 PRIMARY KEY,
    review_id   BIGINT                    NOT NULL REFERENCES reviews (id) ON DELETE CASCADE,
    task_id     BIGINT                    REFERENCES task_items (id) ON DELETE CASCADE,
    step_id     BIGINT                    REFERENCES vision_steps (id) ON DELETE CASCADE,
    position    INTEGER                   NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT review_top_items_one_target CHECK ((task_id IS NULL) <> (step_id IS NULL))
);
CREATE INDEX review_top_items_review ON review_top_items (review_id);

-- FR-81-05: a monthly review's decision on each dream (Keep, Revise, Pause).
CREATE TABLE review_dream_decisions (
    id          BIGSERIAL                 PRIMARY KEY,
    review_id   BIGINT                    NOT NULL REFERENCES reviews (id) ON DELETE CASCADE,
    dream_id    BIGINT                    NOT NULL REFERENCES dreams (id) ON DELETE CASCADE,
    decision    VARCHAR(20)               NOT NULL,
    note        VARCHAR(1000),
    created_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP WITH TIME ZONE  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT review_dream_decisions_once UNIQUE (review_id, dream_id)
);
CREATE INDEX review_dream_decisions_review ON review_dream_decisions (review_id);
