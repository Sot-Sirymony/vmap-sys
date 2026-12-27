import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { tr } from '../../i18n/translate';
import type { ReportTab } from './ReportTabs';
import './report.css';

/**
 * V125 FR-125-04: Summary and Details as a two-part switch at the end of the scope line. It is a tab list, so the arrow
 * keys work and the state is announced; its panels are in ReportTabs.
 */
export function ReportViewSwitch({ tab, onTabChange }: Readonly<{ tab: ReportTab; onTabChange: (tab: ReportTab) => void }>) {
  return (
    <Tabs className="report-switch" value={tab === 'details' ? 'details' : 'summary'} aria-label={tr('Report views')}
      onChange={(_event, value: ReportTab) => onTabChange(value)}>
      <Tab value="summary" label={tr('Summary')} id="report-tab-summary" aria-controls="report-panel-summary" />
      <Tab value="details" label={tr('Details')} id="report-tab-details" aria-controls="report-panel-details" />
    </Tabs>
  );
}
