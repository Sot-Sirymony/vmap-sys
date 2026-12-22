-- V82 (BRD 82, FR-82-01 to FR-82-06): first principles in the Streamline review.
-- "Boil it down" is a stage before the five stages. Reviews started before V82 keep
-- ground_state NULL ("Not part of this review") and need nothing.

ALTER TABLE streamline_reviews ADD COLUMN ground_state VARCHAR(20);
ALTER TABLE streamline_reviews ADD COLUMN ground_reason VARCHAR(500);
ALTER TABLE streamline_reviews ADD COLUMN real_goal VARCHAR(300);
ALTER TABLE streamline_reviews ADD COLUMN usual_cost NUMERIC(14, 2);
ALTER TABLE streamline_reviews ADD COLUMN cost_unit VARCHAR(10);
ALTER TABLE streamline_reviews ADD CONSTRAINT ck_streamline_reviews_ground_state
    CHECK (ground_state IS NULL OR ground_state IN ('PENDING', 'DONE', 'NOT_NEEDED'));
ALTER TABLE streamline_reviews ADD CONSTRAINT ck_streamline_reviews_cost_unit
    CHECK (cost_unit IS NULL OR cost_unit IN ('MONEY', 'HOURS'));

-- FR-82-03: what the user believes about the goal; a belief may be a limit.
CREATE TABLE streamline_beliefs (
    id BIGSERIAL PRIMARY KEY,
    review_id BIGINT NOT NULL REFERENCES streamline_reviews(id) ON DELETE CASCADE,
    text VARCHAR(300) NOT NULL,
    basis VARCHAR(20),
    is_limit BOOLEAN NOT NULL DEFAULT FALSE,
    limit_source VARCHAR(30),
    owner_name VARCHAR(120),
    owner_unnamed BOOLEAN NOT NULL DEFAULT FALSE,
    item_id BIGINT REFERENCES streamline_items(id) ON DELETE SET NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_streamline_beliefs_basis CHECK (basis IS NULL OR basis IN ('CHECKED', 'INHERITED', 'NOT_SURE')),
    CONSTRAINT ck_streamline_beliefs_limit_source CHECK (limit_source IS NULL
        OR limit_source IN ('PHYSICS', 'LAW_OR_SAFETY', 'PERSON', 'SUPPLIER_OR_MARKET', 'HABIT', 'NOT_SURE'))
);
CREATE INDEX idx_streamline_beliefs_review ON streamline_beliefs(review_id);

-- FR-82-04: what the goal is made of, each part with its own cost in the review's unit.
CREATE TABLE streamline_parts (
    id BIGSERIAL PRIMARY KEY,
    review_id BIGINT NOT NULL REFERENCES streamline_reviews(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    cost NUMERIC(14, 2),
    sort_order INTEGER NOT NULL DEFAULT 0,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_streamline_parts_cost CHECK (cost IS NULL OR cost >= 0)
);
CREATE INDEX idx_streamline_parts_review ON streamline_parts(review_id);

-- FR-82-05: new options built from the checked facts, each with an optional small test in the plan.
CREATE TABLE streamline_options (
    id BIGSERIAL PRIMARY KEY,
    review_id BIGINT NOT NULL REFERENCES streamline_reviews(id) ON DELETE CASCADE,
    text VARCHAR(300) NOT NULL,
    nobody_uses BOOLEAN NOT NULL DEFAULT FALSE,
    test_task_id BIGINT REFERENCES task_items(id) ON DELETE SET NULL,
    test_step_id BIGINT REFERENCES vision_steps(id) ON DELETE SET NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX idx_streamline_options_review ON streamline_options(review_id);
