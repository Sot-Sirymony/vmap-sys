import { useNavigate } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { useAuth } from '../../context/AuthContext';
import { tr } from '../../i18n/translate';
import type { LearningModuleDetail } from '../../types/vision';
import { startLessonVisit } from '../../utils/lessonVisit';
import { HelpWithThis } from '../ai/page-assistant/PageAssistant';
import { Button } from '../common/Button';
import { MODULE_ELSEWHERE } from './moduleElsewhere';

/** A module whose work is done on another page, with program content for it. */
export const isDoneElsewhere = (module: LearningModuleDetail) =>
  module.fields.length === 0 && Boolean(MODULE_ELSEWHERE[module.number]) && Boolean(module.linkPath);

/**
 * V15 (AH-FR-19), V107 (FR-107-32): a module done elsewhere says what to do and where, whether the participant's data
 * already shows it, and has one button: to that page, or to finish the lesson once the plan shows it.
 */
export function ModuleElsewhereCard({ module, saving = false, error, onFinish }: Readonly<{
  module: LearningModuleDetail;
  saving?: boolean;
  error?: string;
  onFinish: () => void;
}>) {
  const navigate = useNavigate();
  const { user } = useAuth();
  if (!isDoneElsewhere(module)) return null;
  const content = MODULE_ELSEWHERE[module.number];
  const completed = module.status === 'COMPLETED';
  const shown = !module.requirementMessage;

  function goThere() {
    if (!completed) startLessonVisit(user?.id, module);
    navigate(module.linkPath as string);
  }

  return (
    <Card component="section" aria-label={tr('Your exercise')}>
      <CardHeader title={tr('Your exercise')} subheader={module.exerciseInstructions}
        action={<HelpWithThis area="exercise" itemId={module.number} title={module.title} />} />
      <CardContent sx={{ display: 'grid', gap: 1.5 }}>
        <Typography variant="body2">{tr(content.todo)}</Typography>
        {!completed && (shown
          ? <Alert severity="success">{tr('Your plan already shows this. Finish the lesson.')}</Alert>
          : <Alert severity="info">{tr('Still to do: {what}', { what: tr(module.requirementMessage ?? '') })}</Alert>)}
        {error && <Alert severity="error">{error}</Alert>}
        <Box>
          {!completed && shown
            ? <Button disabled={saving} onClick={onFinish}>{saving ? tr('Saving…') : tr('Finish this lesson')}</Button>
            : <Button variant={completed ? 'secondary' : 'primary'} onClick={goThere}>{tr('Open {page}', { page: tr(content.page) })}</Button>}
        </Box>
      </CardContent>
    </Card>
  );
}
