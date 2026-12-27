import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import { tr } from '../../i18n/translate';
import { Disclosure } from '../common/Disclosure';

/** V108 (FR-108-15): the question a person has, and the page that answers it. The User Guide has the same table. */
const PAGES = [
  { question: tr('How was my week?'), page: tr('Weekly Review'), to: '/reviews?type=WEEKLY' },
  { question: tr('How was my month?'), page: tr('Monthly Review'), to: '/reviews?type=MONTHLY' },
  { question: tr('What have I learned?'), page: tr('Insights'), to: '/insights' },
  { question: tr('What can I leave out of a goal?'), page: tr('Streamline'), to: '/streamline' },
  { question: tr('Is my plan on track, for someone else to read?'), page: tr('Management Report'), to: '/vision-map/report' },
  { question: tr('What did I report last time?'), page: tr('Reports'), to: '/vision-map/reports' },
  { question: tr('Who can see my plan?'), page: tr('Shared by me'), to: '/shared-by-me' },
  { question: tr('How do I get my data out?'), page: tr('Import / Export'), to: '/import-export' },
];

export function WhichPage() {
  const [open, setOpen] = useState(false);
  return (
    <Disclosure label={tr('Looking for something else?')} open={open} onToggle={setOpen}>
      <Box component="ul" className="field-full" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {PAGES.map(({ question, page, to }) => (
          <Box component="li" key={to} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1, minHeight: 44 }}>
            <span>{question}</span>
            <Link component={RouterLink} to={to} sx={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{page}</Link>
          </Box>
        ))}
      </Box>
    </Disclosure>
  );
}
