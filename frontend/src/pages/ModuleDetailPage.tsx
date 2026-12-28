import { FormEvent, useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { completeModule, getModule, listModules } from '../api/moduleApi';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { Button } from '../components/common/Button';
import { DraftRestoreBar } from '../components/common/DraftRestoreBar';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Input } from '../components/common/Input';
import { Textarea } from '../components/common/Textarea';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { completeModuleActionStep, getEntryPrivacy } from '../api/growthApi';
import type { LearningModuleDetail, ModuleField, ModuleRow } from '../types/vision';
import { useFormDraft } from '../hooks/useFormDraft';
import { useI18n } from '../i18n/I18nContext';
import { PitchCoachCard } from '../components/ai/PitchCoachCard';
import { ModuleHelpCard } from '../components/ai/ModuleHelpCard';
import { PageSection } from './PageSection';
import { HelpWithThis, PageAssistantProvider, PageHelpButton, type PageFormSource } from '../components/ai/page-assistant/PageAssistant';
import { endLessonVisit } from '../utils/lessonVisit';
import { isDoneElsewhere, ModuleElsewhereCard } from '../components/modules/ModuleElsewhereCard';
import { ModuleReadinessCheck } from '../components/modules/ModuleReadinessCheck';
import { ICON_SIZE } from '../design/sizes';

/** v0.1 FR-11: module 11, Make a Clear Ask, holds the pitch (AI-FR-16 practises it). */
const PITCH_MODULE = 11;

function emptyRow(fields: ModuleField[]): ModuleRow {
  return Object.fromEntries(fields.map((field) => [field.key, '']));
}

/**
 * FR-72: one module. A module with fields saves its own exercise; one without
 * is proven by the user's existing data, so it links there and says what is
 * still missing rather than asking for a second copy.
 */
export function ModuleDetailPage() {
  const { t, language } = useI18n();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const number = Number(useParams().moduleNumber);
  const [module, setModule] = useState<LearningModuleDetail | null>(null);
  const [rows, setRows] = useState<ModuleRow[]>([]);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  // V68 GM-FR-01: the action step note box, open while ticking or editing.
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  // V107 (FR-107-31): how the lesson was finished just now, which is where the way on stands.
  const [finishedBy, setFinishedBy] = useState<'action' | 'exercise' | null>(null);

  // V107 (FR-107-04): the exercise as typed; it counts only for the module whose rows are shown.
  const unsaved = useFormDraft({ name: 'module', id: number, open: module !== null && module.number === number && module.fields.length > 0,
    values: { rows }, onRestore: (kept) => { setJustSaved(false); setRows(kept.rows); } });

  const load = useCallback(async () => {
    if (!token) {
      return;
    }
    setLoadError('');
    try {
      const next = await getModule(token, number, language);
      setModule(next);
      setRows(next.rows.length > 0 ? next.rows : [emptyRow(next.fields)]);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load this module.'));
    }
  }, [token, number, language]);

  useEffect(() => {
    setJustSaved(false);
    setFinishedBy(null);
    setNoteOpen(false);
    void load();
  }, [load]);
  // V107 (FR-107-32): back at a lesson, the bar that led here has done its work.
  useEffect(() => endLessonVisit(user?.id), [user?.id]);

  function updateRow(index: number, key: string, value: string) {
    setRows((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)));
  }

  async function save() {
    if (!token || !module) {
      return;
    }
    setSaving(true);
    setSaveError('');
    setJustSaved(false);
    const settled = unsaved.saving();
    try {
      const saved = await completeModule(token, number, module.fields.length > 0 ? rows : [], language);
      setModule(saved);
      settled();
      setJustSaved(true);
      setFinishedBy('exercise');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('Unable to save this exercise.'));
    } finally {
      setSaving(false);
    }
  }

  function openNote() {
    setNoteDraft(module?.actionNote ?? '');
    setNoteOpen(true);
  }

  async function handleActionStep() {
    if (!token) return;
    setSaveError('');
    if (noteDraft.length > 1000) {
      setSaveError(t('Keep it to 1,000 characters.'));
      return;
    }
    try {
      setModule(await completeModuleActionStep(token, number, language, noteDraft));
      if (!module?.actionDoneAt) setFinishedBy('action');
      setNoteOpen(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : t('Unable to save.'));
    }
  }

  // V15 (AH-FR-05, AH-FR-06): the assistant reads the exercise rows as typed, and a card fills one field.
  const formSource: PageFormSource | null = module && module.fields.length > 0 ? {
    itemId: module.number,
    read: () => Object.fromEntries(rows.slice(0, 3).flatMap((row, index) =>
      module.fields.map((field) => [`row${index}.${field.key}`, row[field.key] ?? '']))),
    apply: (key, value) => {
      const match = /^row(\d)\.(.+)$/.exec(key);
      if (!match) {
        return;
      }
      const index = Number(match[1]);
      setJustSaved(false);
      setRows((current) => {
        const next = [...current];
        while (next.length <= index) {
          next.push(emptyRow(module.fields));
        }
        next[index] = { ...next[index], [match[2]]: value };
        return next;
      });
    },
    fieldLabel: (key) => {
      const match = /^row(\d)\.(.+)$/.exec(key);
      const field = match ? module.fields.find((item) => item.key === match[2]) : undefined;
      return field ? (rows.length > 1 ? `${field.label} (${t('row {number}', { number: Number(match?.[1]) + 1 })})` : field.label) : undefined;
    },
  } : null;

  // V117 (FR-117-26): the heading is the name in the top bar, the title of the lesson stands under it.
  const name = t('Module {moduleNumber}', { moduleNumber: number });
  return (
    // V15 (AH-FR-01, AH-FR-22): the page assistant on a module page.
    <PageAssistantProvider page="MODULE" itemId={Number.isFinite(number) ? number : null} form={formSource}
      current={module ? { area: 'exercise', itemId: module.number, title: module.title } : null}>
    <PageSection title={name} subtitle="" actions={<PageHelpButton />}>
      <Breadcrumbs crumbs={[{ label: t('Session Path'), to: '/modules' }, { label: name }]} />
      {loadError && <ErrorMessage message={t(loadError)} />}
      {!module && !loadError && <Loading />}
      {module && (
        <Stack spacing={2}>
          <div>
            <Typography component="h2" sx={{ fontSize: 'var(--font-title-panel)', fontWeight: 700 }}>{module.title}</Typography>
            <Typography variant="body2" color="text.secondary">{module.summary}</Typography>
          </div>
          {module.actionStep && module.status !== 'COMPLETED' && (
            <Typography variant="body1">{t('Do one of these to finish: the action step or the exercise.')}</Typography>
          )}
          <Card>
            <CardHeader title={t('The idea')} />
            <CardContent>
              <Typography variant="body1">{module.guidance}</Typography>
            </CardContent>
          </Card>

          {module.actionStep && (
            // V66 (GS-FR-19, D-66-8): one action step; ticking it completes the module and opens the next.
            <Card component="section" aria-label={t('Action step')}>
              <CardHeader title={t('Action step')} />
              <CardContent>
                <Typography variant="body1">{module.actionStep}</Typography>
                {module.actionDoneAt && (
                  <Typography variant="body2" sx={{ mt: 1 }} role="status">
                    {t('Done on {date}. The next module is open.', { date: module.actionDoneAt.slice(0, 10) })}
                  </Typography>
                )}
                {module.actionDoneAt && module.actionNote && !noteOpen && (
                  <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                    {t('Your note: {note}', { note: module.actionNote })}
                  </Typography>
                )}
                {noteOpen ? (
                  <Stack spacing={1} sx={{ mt: 1 }}>
                    <label htmlFor="action-step-note">
                      <Typography variant="body2">{t('Note (optional)')}</Typography>
                    </label>
                    <Textarea id="action-step-note" value={noteDraft} maxLength={1000}
                      onChange={(event) => setNoteDraft(event.target.value)} />
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      {/* The exercise has the page's solid button (FR-107-30). */}
                      <Button variant="secondary" onClick={() => void handleActionStep()}>{t('Save')}</Button>
                      <Button variant="text" onClick={() => setNoteOpen(false)}>{t('Cancel')}</Button>
                    </Box>
                  </Stack>
                ) : (
                  <Box sx={{ mt: 1 }}>
                    {module.actionDoneAt ? (
                      <Button variant="secondary" onClick={openNote}>{module.actionNote ? t('Edit note') : t('Add a note')}</Button>
                    ) : (
                      <Button variant="secondary" onClick={openNote}>{t('I did this action step')}</Button>
                    )}
                  </Box>
                )}
                {saveError && noteOpen && <Alert severity="error" sx={{ mt: 1 }}>{t(saveError)}</Alert>}
                {finishedBy === 'action' && <LessonFinished token={token} number={module.number} solid />}
              </CardContent>
            </Card>
          )}

          {/* V15 (AH-FR-19): a module done on another page says what to do there and whether it is done. */}
          <ModuleElsewhereCard module={module} saving={saving} error={saveError && !noteOpen ? t(saveError) : undefined} onFinish={() => void save()} />

          {module.coachRating != null && (
            <Alert severity="info">
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {t('{name} rated this {score} of 5', { name: module.coachName ?? t('Your coach'), score: module.coachRating })}
              </Typography>
              {module.coachFeedback && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{module.coachFeedback}</Typography>}
            </Alert>
          )}

          {token && (
            <ModuleHelpCard
              token={token}
              module={module}
              rows={rows}
              onUseDraft={(draft) => {
                setJustSaved(false);
                setRows(draft.length > 0 ? draft : [emptyRow(module.fields)]);
              }}
            />
          )}

          {module.number === PITCH_MODULE && token && (
            <PitchCoachCard token={token} initialPitch={module.rows[0]?.pitch ?? ''} />
          )}

          {!isDoneElsewhere(module) && <Card>
            <CardHeader title={t('Your exercise')} subheader={module.exerciseInstructions}
              action={<HelpWithThis area="exercise" itemId={module.number} title={module.title} />} />
            <CardContent>
              <Box component="form" onSubmit={(event: FormEvent) => { event.preventDefault(); void save(); }} sx={{ display: 'grid', gap: 2 }}>
                {unsaved.offered && <DraftRestoreBar onRestore={unsaved.restore} onDiscard={unsaved.discard} />}
                {module.number === PITCH_MODULE && <PitchReader />}
                {module.fields.length > 0 && rows.map((row, index) => (
                  <Box key={index} sx={{ display: 'grid', gap: 1, pb: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
                    {module.fields.map((field) => (
                      <label key={field.key}>
                        {field.label}
                        {field.type === 'rating' ? (
                          <Input type="number" min="1" max="5" aria-label={field.label} value={row[field.key] ?? ''}
                            onChange={(event) => updateRow(index, field.key, event.target.value)} required />
                        ) : (
                          // V107 (FR-107-34): grows with the answer.
                          <Textarea rows={1} maxLength={2000} aria-label={field.label} value={row[field.key] ?? ''}
                            onChange={(event) => updateRow(index, field.key, event.target.value)} required />
                        )}
                      </label>
                    ))}
                    {rows.length > 1 && (
                      <Box>
                        <IconButton
                          size="small"
                          aria-label={t('Remove row {number}', { number: index + 1 })}
                          onClick={() => setRows((current) => current.filter((_row, rowIndex) => rowIndex !== index))}
                        >
                          <X size={ICON_SIZE.inline} />
                        </IconButton>
                      </Box>
                    )}
                  </Box>
                ))}
                {module.fields.length === 0 && module.requirementMessage && (
                  <Alert severity="info">{t(module.requirementMessage)}</Alert>
                )}
                {token && module.fields.length > 0 && <ModuleReadinessCheck token={token} module={module} rows={rows} />}
                {saveError && !noteOpen && <Alert severity="error">{t(saveError)}</Alert>}
                {justSaved && <Alert severity="success">{t('Saved.')}</Alert>}
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {module.fields.length > 0 && (
                    <Button variant="secondary" onClick={() => setRows((current) => [...current, emptyRow(module.fields)])}>{t('Add another')}</Button>
                  )}
                  {module.linkPath && (
                    <Button variant="secondary" onClick={() => navigate(module.linkPath as string)}>{t('Go there')}</Button>
                  )}
                  {(module.fields.length > 0 || module.status !== 'COMPLETED') && (
                    <Button type="submit" variant={finishedBy ? 'secondary' : 'primary'} disabled={saving || Boolean(module.requirementMessage)}>
                      {saving ? t('Saving…') : module.fields.length > 0 ? t('Save exercise') : t('Mark as done')}
                    </Button>
                  )}
                </Box>
              </Box>
            </CardContent>
          </Card>}
          {module.status === 'COMPLETED' && finishedBy !== 'action' && (
            <LessonFinished token={token} number={module.number} solid={finishedBy !== null} />
          )}
        </Stack>
      )}
    </PageSection>
    </PageAssistantProvider>
  );
}

/** V107 (FR-107-09): a coach reads the pitch once it is saved, so this stands there before. */
function PitchReader() {
  const { t } = useI18n();
  const { token } = useAuth();
  const [coached, setCoached] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    let current = true;
    void (async () => {
      try {
        const privacy = await getEntryPrivacy(token);
        if (current) setCoached(Boolean(privacy?.coachName));
      } catch {
        // Without an answer the safe sentence is the one that warns.
        if (current) setCoached(true);
      }
    })();
    return () => { current = false; };
  }, [token]);

  return coached ? <Alert severity="info">{t('Your coach can read this pitch and rate it.')}</Alert> : null;
}

/** V107 (FR-107-31): after a finished lesson, the next one and the way back to all of them. */
function LessonFinished({ token, number, solid }: Readonly<{ token: string | null; number: number; solid: boolean }>) {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const [next, setNext] = useState<{ number: number; title: string } | null>(null);

  useEffect(() => {
    if (!token) return undefined;
    let current = true;
    listModules(token, language).then(
      (modules) => current && setNext(modules.find((module) => module.status === 'AVAILABLE' && module.number !== number) ?? null),
      // Without the next title, "Back to all lessons" still leads on.
      () => {});
    return () => { current = false; };
  }, [token, language, number]);

  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }} data-testid="lesson-finished">
      {next && (
        <Button variant={solid ? 'primary' : 'secondary'} onClick={() => navigate(`/modules/${next.number}`)}>
          {t('Next lesson: {title}', { title: next.title })}
        </Button>
      )}
      <Button variant="secondary" onClick={() => navigate('/modules')}>{t('Back to all lessons')}</Button>
    </Box>
  );
}
