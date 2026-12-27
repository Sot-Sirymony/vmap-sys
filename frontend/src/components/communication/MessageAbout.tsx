import { useEffect, useState } from 'react';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { listObstacles } from '../../api/obstacleApi';
import { tr } from '../../i18n/translate';
import type { Obstacle, TaskItem } from '../../types/vision';
import type { MessageForm } from './useMessageForm';

const NONE = 'none';

const isOpen = (obstacle: Obstacle) => !obstacle.archived && (obstacle.status === 'OPEN' || obstacle.status === 'IN_PROGRESS');

/**
 * V106 (FR-106-26): the form names what the message is about, and a new message written from a task or a person takes
 * that obstacle along; with more than one it asks "About which one?", with "None of these".
 */
export function MessageAbout({ token, form, creating, tasks }: Readonly<{
  token: string;
  form: MessageForm;
  creating: boolean;
  tasks: TaskItem[];
}>) {
  const { values, set } = form;
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    const load = async () => setObstacles((await listObstacles(token)) ?? []);
    // Naming the subject is a help; the message can be written without it.
    load().catch(() => setObstacles([]));
  }, [token]);

  const task = tasks.find((item) => String(item.id) === values.relatedTaskId);
  const partnerId = Number(values.partnerId) || null;
  // The task's obstacles when the message is written from a task, else those the person is on.
  const candidates = obstacles.filter((obstacle) => isOpen(obstacle) && (values.relatedTaskId
    ? String(obstacle.relatedTaskId) === values.relatedTaskId
    : Boolean(partnerId) && obstacle.helpers?.some((link) => link.partnerId === partnerId)));
  const chosen = obstacles.find((obstacle) => String(obstacle.id) === values.relatedObstacleId);

  function choose(value: string) {
    const obstacle = candidates.find((item) => String(item.id) === value);
    setDeclined(!obstacle);
    set('relatedObstacleId')(obstacle ? String(obstacle.id) : '');
    const link = obstacle?.helpers?.find((item) => item.partnerId === partnerId);
    set('relatedHelperId')(link ? String(link.helperId) : '');
  }

  const only = candidates.length === 1 ? String(candidates[0].id) : '';
  useEffect(() => {
    if (creating && only && !values.relatedObstacleId && !declined) {
      choose(only);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creating, only, values.relatedObstacleId, declined]);

  const about = [task?.title, chosen?.title].filter(Boolean).join(' · ');
  if (!about && !(creating && candidates.length > 0)) {
    return null;
  }
  return (
    <div className="field-full">
      {about && <Typography variant="body2" sx={{ mb: 1 }}>{tr('About: {title}', { title: about })}</Typography>}
      {creating && candidates.length > 0 && (
        <label>
          {tr('About which one?')}
          <FormControl fullWidth size="small">
            <Select SelectDisplayProps={{ 'aria-label': tr('About which one?') }} displayEmpty
              value={chosen ? String(chosen.id) : declined ? NONE : ''} onChange={(event) => choose(event.target.value)}>
              <MenuItem value="" disabled>{tr('Choose one')}</MenuItem>
              {candidates.map((obstacle) => <MenuItem value={String(obstacle.id)} key={obstacle.id}>{obstacle.title}</MenuItem>)}
              <MenuItem value={NONE}>{tr('None of these')}</MenuItem>
            </Select>
          </FormControl>
        </label>
      )}
    </div>
  );
}
