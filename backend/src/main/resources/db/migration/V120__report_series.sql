-- V51 (BRD 51.0.0, FR-51-01, A-02): a saved report belongs to a series, so
-- the Reports list can group a monthly (or weekly) run of reports and show a
-- trend across its final reports. series_id is the id of the series' first
-- report. A report made with "New report from this" joins its source's
-- series; any other report joins the series of the reports with the same
-- scope, or starts its own. Grouping never changes a report's figures.
ALTER TABLE management_reports ADD COLUMN series_id BIGINT;

-- Existing reports: one series per scope (user, kind, area, dream), named
-- after its earliest report.
UPDATE management_reports SET series_id = (
    SELECT MIN(other.id) FROM management_reports other
    WHERE other.user_id = management_reports.user_id
      AND other.scope_kind = management_reports.scope_kind
      AND COALESCE(other.area_id, 0) = COALESCE(management_reports.area_id, 0)
      AND COALESCE(other.dream_id, 0) = COALESCE(management_reports.dream_id, 0));

CREATE INDEX idx_management_reports_series ON management_reports (user_id, series_id);
