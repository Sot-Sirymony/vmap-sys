import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import type { AddState } from './reviewList';
import { scrollToPart } from '../../utils/scroll';

/** V76 (FR-76-49): Add plan with the reason it waits beside it. The page keeps it at the bottom of a phone screen. */
export function AddPlanBar({ state, error, onAdd }: Readonly<{ state: AddState; error: string; onAdd: () => void }>) {
  const { target } = state;
  const show = () => {
    const heading = target && document.getElementById(target);
    if (heading) {
      scrollToPart(heading);
      heading.focus({ preventScroll: true });
    }
  };
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1, flexWrap: 'wrap', ml: 'auto', minWidth: 0 }}>
      {error && <Alert severity="error" sx={{ flexBasis: '100%', py: 0 }}>{error}</Alert>}
      <Box id="pb-add-reason" aria-live="polite">
        {target ? (
          <Link component="button" type="button" variant="body2" onClick={show}>{state.reason}</Link>
        ) : state.reason && <Typography variant="body2" color="text.secondary">{state.reason}</Typography>}
      </Box>
      <Button disabled={!state.ready} aria-describedby="pb-add-reason" onClick={onAdd}>{tr('Add plan')}</Button>
    </Box>
  );
}
