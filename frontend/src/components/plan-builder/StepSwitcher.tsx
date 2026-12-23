import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import useMediaQuery from '@mui/material/useMediaQuery';
import { tr } from '../../i18n/translate';
import { type StepRow, needsTasks } from './draftModel';

/** FR-76-16: how a step stands, in words. */
export function stepState(row: StepRow) {
  if (!row.complex) {
    return tr('Simple');
  }
  return needsTasks(row) ? tr('Needs tasks') : row.count === 1 ? tr('1 task') : tr('{count} tasks', { count: row.count });
}

/** V76 (FR-76-16): the goal's steps, the ones that need tasks first. One list on a phone (FR-76-54). */
export function StepSwitcher({ rows, activeId, onChoose }: Readonly<{ rows: StepRow[]; activeId: string; onChoose: (row: StepRow) => void }>) {
  const phone = useMediaQuery('(max-width:599.95px)');
  const label = (row: StepRow) => `${row.title.trim() || tr('Untitled step')} · ${row.complex ? stepState(row) : tr('Simple · Break into tasks')}`;
  const choose = (id: string) => {
    const row = rows.find((item) => item.id === id);
    if (row) {
      onChoose(row);
    }
  };
  if (phone) {
    return (
      <TextField select size="small" fullWidth label={tr('Step')} value={activeId} onChange={(event) => choose(event.target.value)}>
        {rows.map((row) => <MenuItem key={row.id} value={row.id} sx={{ whiteSpace: 'normal' }}>{label(row)}</MenuItem>)}
      </TextField>
    );
  }
  return (
    <Box component="nav" aria-label={tr('Steps')}>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {rows.map((row) => (
          <Box component="li" key={row.id} sx={{ minWidth: 0 }}>
            <MuiButton size="small" color="inherit" variant={row.id === activeId ? 'outlined' : 'text'} aria-current={row.id === activeId ? 'step' : undefined}
              onClick={() => onChoose(row)}
              sx={{ textTransform: 'none', textAlign: 'left', overflowWrap: 'anywhere', fontWeight: row.id === activeId ? 700 : 400 }}>
              {label(row)}
            </MuiButton>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
