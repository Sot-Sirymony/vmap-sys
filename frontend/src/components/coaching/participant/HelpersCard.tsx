import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { tr } from '../../../i18n/translate';
import type { Helper } from '../../../types/vision';
import { HELPER_KIND_LABELS, helperCategoryFor } from '../../../utils/helperCategories';

/** V38 (D-38-9): the participant's helpers with counts, read-only; never which obstacles they help with. */
export function HelpersCard({ helpers }: Readonly<{ helpers: Helper[] }>) {
  return (
    <Card component="section" aria-label={tr('Helpers')}>
      <CardHeader title={tr('Helpers')} subheader={tr('Who and what the participant counts on to remove obstacles. Read-only.')} />
      <CardContent>
        <Stack spacing={1} component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {helpers.map((helper) => (
            <Box component="li" key={helper.id}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {helper.name} <Chip size="small" label={HELPER_KIND_LABELS[helper.kind]} />
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {helperCategoryFor(helper.category).label}
                {' · '}{tr('{count} open obstacles', { count: helper.openObstacles })}
                {' · '}{tr('{count} helping', { count: helper.helping })}
                {' · '}{tr('{count} done', { count: helper.done })}
              </Typography>
            </Box>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
