import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { X } from 'lucide-react';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Switch from '@mui/material/Switch';
import { ICON_SIZE } from '../../../design/sizes';
import { tr } from '../../../i18n/translate';
import { ASSISTANT_SETTINGS_PATH } from './assistantPaths';
import { setWorkWithPlan, useWorkWithPlan } from './workWithPlan';

const HINT_KEY = 'vms.assistant.planHintClosed';

function hintClosed(): boolean {
  try {
    return window.localStorage.getItem(HINT_KEY) === 'yes';
  } catch {
    return false;
  }
}

type Props = {
  disabled?: boolean;
  /** V132 (FR-132-10): one line above a conversation, instead of the card on the welcome screen. */
  compact?: boolean;
};

/**
 * The person's switch between the Assistant with its tools and the coach without them; its state is said in words.
 * V132 (FR-132-08, FR-132-10): a card on the welcome screen, whose sentence can be closed, and a line once they talk.
 */
export function WorkWithPlanSwitch({ disabled = false, compact = false }: Readonly<Props>) {
  const on = useWorkWithPlan();
  const [closed, setClosed] = useState(hintClosed);

  function closeHint() {
    try {
      window.localStorage.setItem(HINT_KEY, 'yes');
    } catch {
      // Storage is blocked: it shows again next time.
    }
    setClosed(true);
  }

  return (
    <div className={compact ? 'ai-plan-bar' : 'ai-plan-card'}>
      <div className="ai-plan-switch">
        <FormControlLabel
          sx={{ mr: 0 }}
          control={<Switch checked={on} disabled={disabled} onChange={(event) => setWorkWithPlan(event.target.checked)} />}
          label={tr('Work with my plan (MCP)')}
        />
        <span role="status" className="ai-plan-state">{on ? tr('On') : tr('Off')}</span>
      </div>
      {!compact && !closed && (
        <div className="ai-plan-hint">
          <span>{on ? tr('On: the Assistant can look things up and propose changes.') : tr('Off: just talking; your plan is not used.')}</span>
          <IconButton aria-label={tr('Close')} onClick={closeHint}><X size={ICON_SIZE.control} /></IconButton>
        </div>
      )}
      <Link component={RouterLink} to={ASSISTANT_SETTINGS_PATH} variant="body2" className="ai-plan-link">
        {compact ? tr('Permissions') : tr('Choose what it may do')}
      </Link>
    </div>
  );
}
