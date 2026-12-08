-- V41 (BRD 41.0.1, D-41-1): a fourth interface style, TRACKER. The column is
-- VARCHAR(20) with no check constraint (V20, V93), and the InterfaceStyle enum
-- already rejects unknown values at the API (Q-41-4), so only the column
-- comment changes, to document the allowed values. No account is moved.
COMMENT ON COLUMN app_users.interface_style IS 'CLASSIC, MODERN, LIQUID_GLASS or TRACKER (BRD 26, BRD 41)';
