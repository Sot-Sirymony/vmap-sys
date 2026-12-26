-- BRD 102.3 (FR-102.3-06, D-102.3-4): the Glass or Solid choice of Liquid Glass — Premium,
-- kept on the account. Everyone starts with glass; it only shows in that style.
ALTER TABLE app_users ADD COLUMN solid_surfaces BOOLEAN NOT NULL DEFAULT FALSE;
