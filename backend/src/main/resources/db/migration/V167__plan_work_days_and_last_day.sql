-- V76 Phase 3 (BRD V76.0.0).

-- FR-76-34: the days the user works on their plans, as a comma list (MON,TUE);
-- empty means Monday to Friday, the days Today's daily share already assumed.
ALTER TABLE app_users ADD COLUMN plan_work_days VARCHAR(27);

-- FR-76-39: a monthly review can be on the last day of the month, kept as 31.
ALTER TABLE dream_review_rhythms DROP CONSTRAINT ck_dream_review_rhythms_monthly;
ALTER TABLE dream_review_rhythms ADD CONSTRAINT ck_dream_review_rhythms_monthly
    CHECK (monthly_day IS NULL OR monthly_day BETWEEN 1 AND 28 OR monthly_day = 31);
