import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useOptionalToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';

/** FR-104-28: a join code with Copy. */
export function JoinCode({ code, cohortName }: Readonly<{ code: string; cohortName: string }>) {
  const { showToast } = useOptionalToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      showToast(tr('Join code copied.'));
    } catch {
      showToast(tr('The code could not be copied. Select it and copy it yourself.'), { kind: 'error' });
    }
  }

  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      <Typography variant="body2" component="span">
        {tr('Join code')}: <strong style={{ letterSpacing: '0.1em' }}>{code}</strong>
      </Typography>
      <Button type="button" variant="text" aria-label={tr('Copy the join code of {name}', { name: cohortName })} onClick={() => void copy()}>
        {tr('Copy')}
      </Button>
    </Box>
  );
}
