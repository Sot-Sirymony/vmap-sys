import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { ReviewTopItem } from '../../types/vision';
import { workStatusLabels } from '../../utils/enumLabels';

function statusWords(item: ReviewTopItem) {
  if (item.done) return tr('Done');
  if (item.archived) return tr('Archived');
  return item.status ? tr(workStatusLabels[item.status]) : '';
}

/**
 * V81 (FR-81-22, D-81-3): the top three chosen in last week's weekly review,
 * one line each with its status in words, inside Today's plan area. Nothing
 * shows without a finished weekly review of last week. V108 (FR-108-07): the
 * focus written in that review stands above them.
 */
export function WeekTopThree({ items, focus, onOpen }: Readonly<{
  items: ReviewTopItem[]; focus?: string | null; onOpen: (item: ReviewTopItem) => void;
}>) {
  return (
    <>
      {focus && (
        <Box component="section" aria-labelledby="week-focus-heading" sx={{ mt: 1.5 }}>
          <Typography id="week-focus-heading" variant="subtitle2" component="h3">{tr('This week\'s focus')}</Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{focus}</Typography>
        </Box>
      )}
      {items.length > 0 && <TopItems items={items} onOpen={onOpen} />}
    </>
  );
}

function TopItems({ items, onOpen }: Readonly<{ items: ReviewTopItem[]; onOpen: (item: ReviewTopItem) => void }>) {
  return (
    <Box component="section" aria-labelledby="week-top-heading" sx={{ mt: 1.5 }}>
      <Typography id="week-top-heading" variant="subtitle2" component="h3">{tr('This week\'s top 3')}</Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {items.map((item) => (
          <li key={`${item.kind}:${item.id}`}>
            <Typography variant="body2" component="span">
              <Link component="button" type="button" variant="body2" onClick={() => onOpen(item)}
                sx={{ textDecoration: item.done ? 'line-through' : undefined, verticalAlign: 'baseline' }}>
                {item.code ? `${item.code} ${item.title}` : item.title}
              </Link>
              {' · '}{statusWords(item)}
            </Typography>
          </li>
        ))}
      </Box>
    </Box>
  );
}
