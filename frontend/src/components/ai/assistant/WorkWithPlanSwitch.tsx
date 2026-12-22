import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { tr } from '../../../i18n/translate';
import { setWorkWithPlan, useWorkWithPlan } from './workWithPlan';

/** The person's switch between the Assistant with its tools and the coach without them; its state is said in words. */
export function WorkWithPlanSwitch({ disabled = false }: { disabled?: boolean }) {
  const on = useWorkWithPlan();
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      <FormControlLabel
        sx={{ mr: 0 }}
        control={<Switch checked={on} disabled={disabled} onChange={(event) => setWorkWithPlan(event.target.checked)} />}
        label={tr('Work with my plan (MCP)')}
      />
      <Typography variant="body2" color="text.secondary" role="status">
        {on ? tr('On: the Assistant can look things up and propose changes.') : tr('Off: just talking; your plan is not used.')}
      </Typography>
    </Box>
  );
}
