import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useNavigate } from 'react-router';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { onWritten } from '../../api/apiClient';
import { getModule } from '../../api/moduleApi';
import { ICON_SIZE } from '../../design/sizes';
import { useI18n } from '../../i18n/I18nContext';
import type { LessonVisit } from '../../utils/lessonVisit';
import { Button } from '../common/Button';
import { MODULE_ELSEWHERE } from './moduleElsewhere';

/** V107 (FR-107-32): on the page where a lesson is done, what to do there and the way back. It says Done once the plan shows it. */
export function LessonBar({ token, lesson, onClose }: Readonly<{ token: string; lesson: LessonVisit; onClose: () => void }>) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const [done, setDone] = useState(false);

  useEffect(() => {
    let current = true;
    const look = async () => {
      try {
        const module = await getModule(token, lesson.number, language);
        if (current) setDone(module.status === 'COMPLETED' || !module.requirementMessage);
      } catch {
        // The bar still leads back, where the lesson says what is missing.
      }
    };
    void look();
    const stop = onWritten(() => void look());
    return () => {
      current = false;
      stop();
    };
  }, [token, language, lesson.number]);

  return (
    <Box component="section" className="page-notices lesson-bar" aria-label={t('Lesson')} data-testid="lesson-bar">
      <div className="page-notices__line">
        <Typography variant="body2" component="span" role="status">
          {done ? t('Lesson: {title}. Done: your plan shows it.', { title: lesson.title })
            : t('Lesson: {title}. {todo}', { title: lesson.title, todo: t(MODULE_ELSEWHERE[lesson.number]?.todo ?? '') })}
        </Typography>
        <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
          <Button variant="secondary" onClick={() => navigate(`/modules/${lesson.number}`)}>{t('Back to the lesson')}</Button>
          <IconButton size="small" aria-label={t('Close')} onClick={onClose}><X size={ICON_SIZE.control} aria-hidden /></IconButton>
        </Box>
      </div>
    </Box>
  );
}
