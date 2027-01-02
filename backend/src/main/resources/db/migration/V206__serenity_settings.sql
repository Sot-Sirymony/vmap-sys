-- BRD V146 (section 7.2): the settings of the Serenity theme, as one text value on the account.
-- Empty means they were never chosen, and the defaults apply. No existing column or row changes.
ALTER TABLE app_users ADD COLUMN serenity_settings VARCHAR(600);
