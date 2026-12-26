import Box from '@mui/material/Box';
import { Link } from 'react-router';
import { tr } from '../../i18n/translate';
import type { DashboardSignals, SignalItem } from '../../types/vision';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';
import { hiddenBlocked, hiddenText } from './planSignals';
import { PlaceLink } from '../in-place/PlaceLink';

/** V102 (FR-102-13): what the number Blocked counts, tasks and steps, each with what holds it up. */
export function BlockedDialog({ signals, tasksLink, onClose }: Readonly<{ signals: DashboardSignals; tasksLink: string; onClose: () => void }>) {
  // V102.1: hidden items count, but are not named here.
  const hidden = hiddenText(hiddenBlocked(signals));
  return (
    <Modal title={tr('Blocked')} onClose={onClose}>
      {signals.blocked === 0 && <EmptyState>{tr('Nothing is blocked.')}</EmptyState>}
      <Group title={tr('Steps with a critical obstacle')} items={signals.blockedSteps} path="/steps" />
      <Group title={tr('Blocked tasks')} items={signals.blockedTasks} path="/tasks" />
      {hidden && <p>{hidden}</p>}
      {signals.blockedTasks.length > 0 && <Link to={tasksLink} className="dash-link">{tr('Show the blocked tasks on Tasks')}</Link>}
    </Modal>
  );
}

function Group({ title, items, path }: Readonly<{ title: string; items: SignalItem[]; path: string }>) {
  if (items.length === 0) return null;
  return (
    <Box component="section" aria-label={title} sx={{ mb: 2 }}>
      <Box component="h3" sx={{ m: 0, mb: 0.5, fontSize: 'var(--font-body)', fontWeight: 600 }}>{title}</Box>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {items.map((item) => (
          <Box component="li" key={item.id} sx={{ borderTop: '1px solid var(--divider)' }}>
            <Box component={PlaceLink} to={`${path}/${item.id}`} sx={{ display: 'grid', gap: 0.25, py: 1.25, minHeight: 44, color: 'inherit', textDecoration: 'none', overflowWrap: 'anywhere', '&:hover b': { textDecoration: 'underline' } }}>
              <Box component="b" sx={{ fontWeight: 600 }}>{item.title}</Box>
              {item.reason && <span>{item.reason}</span>}
              {item.where && <Box component="span" sx={{ fontSize: 'var(--font-meta)', color: 'var(--text-secondary)' }}>{item.where}</Box>}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
