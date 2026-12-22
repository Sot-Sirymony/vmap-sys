import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import Typography from '@mui/material/Typography';
import { getAssistantPermissions, saveAssistantPermissions } from '../../../api/assistantApi';
import { tr } from '../../../i18n/translate';
import type { AssistantPermissions } from '../../../types/assistant';

type Box = { key: keyof Omit<AssistantPermissions, 'toolsOn'>; label: string; hint: string };

/** D-83-5: the boxes in the order the BRD lists them; the first two are ticked for a new person. */
const BOXES: Box[] = [
  { key: 'seePlan', label: 'See my plan', hint: 'Look up your dreams, goals, steps, tasks and Today.' },
  { key: 'changeItems', label: 'Add and change items', hint: 'Ask to add or change items. Each change waits for your approval.' },
  { key: 'archive', label: 'Archive and restore', hint: 'Ask to archive or restore items, with your approval.' },
  { key: 'reflections', label: 'Private reflections', hint: 'Read your journals and Daily Log.' },
  { key: 'sharing', label: 'Share links', hint: 'Ask to make share links, with your approval.' },
  { key: 'criticism', label: 'Criticism log', hint: 'Read your criticism log.' },
];

/**
 * V83 (FR-83-17, D-83-5): what the assistant may do for this person. Each box
 * saves when ticked. Turning a box off stops any change still waiting for it.
 * Hidden while the admin has the assistant's tools off.
 */
export function AssistantPermissionsCard({ token }: { token: string | null }) {
  const [permissions, setPermissions] = useState<AssistantPermissions | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }
    getAssistantPermissions(token).then(setPermissions).catch(() => setPermissions(null));
  }, [token]);

  const shown = Boolean(token && permissions?.toolsOn);
  useEffect(() => {
    // The chat links here as Account → AI; bring the card into view.
    if (shown && window.location.hash === '#assistant') {
      document.getElementById('assistant')?.scrollIntoView?.({ block: 'start' });
    }
  }, [shown]);

  if (!token || !permissions?.toolsOn) {
    return null;
  }

  async function handleChange(key: Box['key'], value: boolean) {
    if (!token || !permissions) {
      return;
    }
    const next = { ...permissions, [key]: value };
    // Without "See my plan" the assistant cannot change anything either.
    if (key === 'seePlan' && !value) {
      next.changeItems = false;
      next.archive = false;
    }
    setBusy(true);
    setError('');
    setSaved('');
    try {
      const { toolsOn: _toolsOn, ...body } = next;
      setPermissions(await saveAssistantPermissions(token, body));
      setSaved(tr('Saved'));
    } catch (saveError) {
      setError(saveError instanceof Error ? tr(saveError.message) : tr('Unable to save this.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card id="assistant">
      <CardHeader
        title={tr('What the assistant may do')}
        subheader={tr('The assistant asks before every change, and every change can be undone for 7 days.')}
      />
      <CardContent>
        <FormGroup>
          {BOXES.map((box) => (
            <FormControlLabel
              key={box.key}
              disabled={busy || (box.key !== 'seePlan' && box.key !== 'reflections' && box.key !== 'criticism' && !permissions.seePlan)}
              control={<Checkbox checked={permissions[box.key]} onChange={(event) => void handleChange(box.key, event.target.checked)} />}
              label={(
                <>
                  <Typography variant="body2" component="span">{tr(box.label)}</Typography>
                  <Typography variant="caption" color="text.secondary" component="span" sx={{ display: 'block' }}>{tr(box.hint)}</Typography>
                </>
              )}
              sx={{ alignItems: 'flex-start', mb: 1, '& .MuiCheckbox-root': { pt: 0.25 } }}
            />
          ))}
        </FormGroup>
        <Typography variant="caption" color="text.secondary" role="status" aria-live="polite">{saved}</Typography>
        {error && <Alert severity="error">{error}</Alert>}
      </CardContent>
    </Card>
  );
}
