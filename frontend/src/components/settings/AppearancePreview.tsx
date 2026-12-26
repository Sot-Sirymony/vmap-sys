import './AppearancePreview.css';
import { useState } from 'react';
import { ArrowRight, Maximize, Trash2 } from 'lucide-react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { priorityLabels, workStatusLabels } from '../../utils/enumLabels';
import type { Priority, WorkStatus } from '../../types/vision';
import { Button } from '../common/Button';
import { ChoiceChips } from '../common/ChoiceChips';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { priorityLevel, usePriorityChipStyle } from '../common/PriorityBadge';
import { PriorityIcon } from '../common/PriorityIcon';
import { ProgressBar } from '../common/ProgressBar';
import { familyOf, STATUS_ICONS, useStatusChipStyle } from '../common/StatusChip';

const STATUSES = ['IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'WAITING'] as const satisfies readonly WorkStatus[];
const PRIORITIES: Priority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const EXAMPLE_PERCENT = 62;

type Sample = { status: (typeof STATUSES)[number]; priority: Priority };

/**
 * V122 (FR-122-12 to FR-122-16): the Appearance preview, built from the same
 * parts the app uses. It is an example only: nothing here reads or saves a record.
 */
export function AppearancePreview() {
  const statusStyle = useStatusChipStyle();
  const priorityStyle = usePriorityChipStyle();
  const [sample, setSample] = useState<Sample>({ status: 'IN_PROGRESS', priority: 'MEDIUM' });
  const [saved, setSaved] = useState<Sample>(sample);
  const [focused, setFocused] = useState(false);
  const [asking, setAsking] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [message, setMessage] = useState('');
  const percent = sample.status === 'COMPLETED' ? 100 : EXAMPLE_PERCENT;

  if (removed) {
    return (
      <Card>
        <CardContent sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2" role="status">{tr('Preview removed.')}</Typography>
          <Button variant="secondary" autoFocus onClick={() => setRemoved(false)}>{tr('Undo')}</Button>
        </CardContent>
      </Card>
    );
  }

  const cell = { padding: 'var(--cell-pad-y) var(--cell-pad-x)' };
  return (
    <Card>
      <CardContent className="appearance-preview">
        <div>
          <Typography variant="h2">{tr('Prepare one concept note')}</Typography>
          <Typography variant="body2" color="text.secondary">{tr('Goal under Career Development · target 30 Sep')}</Typography>
        </div>

        {!focused && (
          <>
            <ChoiceChips
              legend={tr('Status')}
              value={sample.status}
              onChange={(status) => setSample({ ...sample, status })}
              choices={STATUSES.map((status) => {
                const Icon = STATUS_ICONS[familyOf(status)];
                return { value: status, label: workStatusLabels[status], style: statusStyle(status).style, icon: <Icon size={ICON_SIZE.control} aria-hidden="true" /> };
              })}
            />
            <ChoiceChips
              legend={tr('Priority')}
              value={sample.priority}
              onChange={(priority) => setSample({ ...sample, priority })}
              choices={PRIORITIES.map((priority) => ({
                value: priority, label: priorityLabels[priority], style: priorityStyle(priority), icon: <PriorityIcon level={priorityLevel(priority) ?? 'low'} />,
              }))}
            />
          </>
        )}

        <div>
          <Typography variant="caption" sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
            <span>{tr('Progress')}</span><span>{percent}%</span>
          </Typography>
          <ProgressBar value={percent} label={tr('Goal progress')} />
        </div>

        {!focused && (
          <div className="appearance-preview__actions">
            <Button endIcon={<ArrowRight size={ICON_SIZE.control} aria-hidden="true" />}
              onClick={() => { setSaved(sample); setMessage(tr('Saved in this preview.')); }}>
              {tr('Primary action')}
            </Button>
            <Button variant="secondary" onClick={() => { setSample(saved); setMessage(tr('Last saved choices restored.')); }}>{tr('Secondary')}</Button>
            <Button variant="dangerOutline" onClick={() => setAsking(true)}>{tr('Delete')}</Button>
          </div>
        )}

        <table className="appearance-preview__tasks">
          <thead>
            <tr><th style={cell}>{tr('Task')}</th><th style={cell}>{tr('Due')}</th></tr>
          </thead>
          <tbody>
            <tr><td style={cell}>Search PubMed</td><td style={cell}>12 Aug</td></tr>
            <tr><td style={cell}>Summarize key findings</td><td style={cell}>19 Aug</td></tr>
          </tbody>
        </table>

        <div className="appearance-preview__foot">
          <button type="button" className="focus-toggle" aria-pressed={focused} onClick={() => { setFocused(!focused); setMessage(''); }}>
            <Maximize size={ICON_SIZE.control} aria-hidden="true" />
            {focused ? tr('Exit focus') : tr('Focus mode')}
          </button>
          <Typography variant="caption" sx={{ color: 'var(--text-faint)' }}>{tr('G-001 · updated just now')}</Typography>
        </div>
        <output className="appearance-preview__message" aria-live="polite">{message}</output>
      </CardContent>
      {asking && (
        <ConfirmDialog
          title={tr('Delete this example?')}
          message={tr('This removes the example from the preview only. You can undo it.')}
          confirmLabel={tr('Delete')}
          danger
          onConfirm={() => { setRemoved(true); setMessage(''); setAsking(false); }}
          onClose={() => setAsking(false)}
        />
      )}
    </Card>
  );
}
