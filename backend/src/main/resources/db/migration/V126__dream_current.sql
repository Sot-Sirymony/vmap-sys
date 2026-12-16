-- V66 (D-66-3, BR-06, GS-FR-04): one dream per user may be the current dream. Other dreams keep their status.
-- The flag goes on each user's most recently updated active dream. "One per user" is kept by DreamService
-- (a partial unique index is not portable to the H2 test database).
ALTER TABLE dreams ADD COLUMN is_current BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE dreams SET is_current = TRUE
WHERE archived = FALSE AND status = 'ACTIVE'
  AND id = (SELECT d2.id FROM dreams d2
            WHERE d2.user_id = dreams.user_id AND d2.archived = FALSE AND d2.status = 'ACTIVE'
            ORDER BY d2.updated_at DESC, d2.id DESC
            FETCH FIRST 1 ROWS ONLY);
CREATE INDEX idx_dreams_user_current ON dreams (user_id, is_current);
