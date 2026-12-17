-- V68 (GM-FR-04 to GM-FR-06, D-68-4, D-68-5, BR-68-4): a gap's source is one partner, one helper or text;
-- a resource gap may have a type; a gap can be closed. Every existing row has at most a text source.
ALTER TABLE goal_gaps ADD COLUMN partner_id BIGINT REFERENCES partners(id) ON DELETE SET NULL;
ALTER TABLE goal_gaps ADD COLUMN helper_id BIGINT REFERENCES helpers(id) ON DELETE SET NULL;
ALTER TABLE goal_gaps ADD COLUMN resource_type VARCHAR(20);
ALTER TABLE goal_gaps ADD COLUMN closed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE goal_gaps ADD CONSTRAINT ck_goal_gaps_one_source CHECK (
    (CASE WHEN partner_id IS NULL THEN 0 ELSE 1 END)
    + (CASE WHEN helper_id IS NULL THEN 0 ELSE 1 END)
    + (CASE WHEN source IS NULL THEN 0 ELSE 1 END) <= 1);
ALTER TABLE goal_gaps ADD CONSTRAINT ck_goal_gaps_resource_type CHECK (
    resource_type IS NULL OR resource_type IN ('MONEY', 'TIME', 'EQUIPMENT', 'CONTACTS', 'OTHER'));
