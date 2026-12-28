import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Step from '@mui/material/Step';
import StepLabel from '@mui/material/StepLabel';
import Stepper from '@mui/material/Stepper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useNavigate, useSearchParams } from 'react-router';
import { dreamIntake, suggestVisionStatement } from '../api/aiPlanApi';
import { createDream } from '../api/dreamApi';
import { createVisionArea, listVisionAreas, updateVisionArea } from '../api/visionAreaApi';
import { AiFailed, AiLeftLine, AiStateLine } from '../components/ai/AiStateLine';
import { aiFailureText, useAiState } from '../components/ai/aiState';
import { SuggestionRating } from '../components/ai/SuggestionRating';
import { Button } from '../components/common/Button';
import { DraftRestoreBar } from '../components/common/DraftRestoreBar';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { STARTER_AREA_SUGGESTIONS } from '../components/forms/VisionAreaWizard';
import { DateField, PrioritySelect, Prompts, twoColumns } from '../components/plan-builder/parts';
import { useAuth } from '../context/AuthContext';
import { useSessionDraft } from '../hooks/useSessionDraft';
import { useI18n } from '../i18n/I18nContext';
import { tr } from '../i18n/translate';
import type { DreamIntake, DreamIntakeAnswer, DreamType, Priority, VisionArea } from '../types/vision';
import { dreamTypeLabels } from '../utils/enumLabels';
import { formPath, thenFrom } from '../utils/planChain';
import { PageSection } from './PageSection';
import { useSaveNumber } from '../hooks/useSaveNumber';

const NEW_AREA = 'new';
const MAX_QUESTIONS = 3;

type Stage = 'AREA' | 'DREAM';

/** The dream as it will be saved; every field stays editable (DC-FR-17). */
type DreamFields = {
  title: string;
  whyImportant: string;
  successDefinition: string;
  targetDate: string | null;
  priority: Priority;
  dreamType: DreamType;
};

/** V111 (FR-111-26): everything written here before it is saved, with the place it was written in. */
type Kept = {
  stage: Stage; areaChoice: string; newAreaName: string; statement: string; sentence: string;
  words: string; answers: DreamIntakeAnswer[]; question: DreamIntake | null; answer: string; fields: DreamFields | null;
  /** The area an earlier attempt made, so going on never makes a second one. */
  createdAreaId: number | null;
  /** V113: the person fills in the fields, so nothing is said as if the assistant had written them. */
  byHand: boolean;
};

const EMPTY_FIELDS: DreamFields = { title: '', whyImportant: '', successDefinition: '', targetDate: null, priority: 'MEDIUM', dreamType: 'LONG_TERM' };

const isEmpty = (fields: DreamFields | null) => fields === null || JSON.stringify(fields) === JSON.stringify(EMPTY_FIELDS);

const errorText = (error: unknown, fallback: string) => (error instanceof Error ? tr(error.message) : tr(fallback));

/**
 * V31 v1 step 1 (BRD 31 stages 1 and 2, DC-FR-02, DC-FR-10 to DC-FR-17): the
 * Start a dream (V113, FR-113-17), before a dream exists. Stage 1 picks or creates the
 * vision area and confirms its vision statement. Stage 2 takes the dream in
 * the participant's own words, asks up to three questions, and restates it.
 * Nothing is saved until "This is right": then the area (if new or edited)
 * and the dream (as an Idea) are saved through the normal endpoints, and Build
 * my plan opens at the goals (D-31-2 as amended). Every step works without AI.
 */
export function DreamCoachStartPage() {
  const { token } = useAuth();
  const { language } = useI18n();
  const navigate = useNavigate();
  const isPhone = useMediaQuery('(max-width:599.95px)');
  const [params] = useSearchParams();
  const then = thenFrom(params);
  const [stage, setStage] = useState<Stage>('AREA');
  const [areas, setAreas] = useState<VisionArea[] | null>(null);
  // Nothing about AI is said before the state is known. V113 (FR-113-14): it is read again after each request.
  const aiState = useAiState(token);
  const aiReady = aiState.ready;
  const [loadError, setLoadError] = useState('');
  const [loads, setLoads] = useState(0);

  // Stage 1.
  const [initialArea] = useState(() => params.get('areaId') ?? '');
  const [areaChoice, setAreaChoice] = useState<string>(initialArea);
  const [newAreaName, setNewAreaName] = useState('');
  const [statement, setStatement] = useState('');
  const [sentence, setSentence] = useState('');
  const [statementRequest, setStatementRequest] = useState<number | null>(null);

  // Stage 2.
  const [words, setWords] = useState('');
  const [answers, setAnswers] = useState<DreamIntakeAnswer[]>([]);
  const [question, setQuestion] = useState<DreamIntake | null>(null);
  const [answer, setAnswer] = useState('');
  const [fields, setFields] = useState<DreamFields | null>(null);
  const [intakeRequest, setIntakeRequest] = useState<number | null>(null);
  // An area made by an earlier attempt, so trying again never makes a second one.
  const [createdAreaId, setCreatedAreaId] = useState<number | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setErrorText] = useState('');
  // V113 (FR-113-15): the AI request that failed, for Try again; none for a failed save.
  const [retry, setRetry] = useState<(() => void) | null>(null);
  // The person fills in the fields, so nothing is said as if the assistant had written them.
  const [byHand, setByHand] = useState(false);

  function setError(text: string, again: (() => void) | null = null) {
    setErrorText(text);
    setRetry(() => again);
  }

  useEffect(() => {
    if (!token) {
      return undefined;
    }
    let cancelled = false;
    setLoadError('');
    listVisionAreas(token)
      .then((list) => {
        if (cancelled) {
          return;
        }
        const active = list.filter((area) => !area.archived);
        setAreas(active);
        // DC-FR-02: "Plan a dream in this area" opens with that area chosen.
        const chosen = active.find((area) => String(area.id) === initialArea);
        setAreaChoice(chosen ? initialArea : active.length === 0 ? NEW_AREA : '');
        setStatement(chosen?.visionStatement ?? '');
      })
      .catch((listError) => !cancelled && setLoadError(errorText(listError, 'Unable to load your vision areas.')));
    return () => {
      cancelled = true;
    };
  }, [token, initialArea, loads]);

  // V111 (FR-111-26): kept like the text of every form (V98); null while the page loads, so nothing is kept or cleared then.
  const kept = useMemo<Kept | null>(() => (areas
    ? { stage, areaChoice, newAreaName, statement, sentence, words, answers, question, answer, fields, createdAreaId, byHand } : null),
  [areas, stage, areaChoice, newAreaName, statement, sentence, words, answers, question, answer, fields, createdAreaId, byHand]);
  const savedStatement = (choice: string) => areas?.find((item) => String(item.id) === choice)?.visionStatement ?? '';
  const draft = useSessionDraft<Kept | null>(areas ? 'dream-coach:new' : null, kept, (value) => !value
    || ![value.newAreaName, value.sentence, value.words, value.answer, value.fields?.title, value.fields?.whyImportant,
      value.fields?.successDefinition, value.fields?.targetDate].some((text) => text?.trim())
    && value.answers.length === 0 && value.statement.trim() === savedStatement(value.areaChoice).trim());

  function restore() {
    const found = draft.restore();
    if (!found) return;
    const known = found.areaChoice === NEW_AREA || areas?.some((item) => String(item.id) === found.areaChoice);
    const plainNow = aiState.known && !aiReady && found.stage === 'DREAM' && !found.fields;
    setStage(known ? found.stage : 'AREA');
    setAreaChoice(known ? found.areaChoice : '');
    setNewAreaName(found.newAreaName);
    setStatement(found.statement);
    setSentence(found.sentence);
    setWords(found.words);
    setAnswers(found.answers);
    setQuestion(plainNow ? null : found.question);
    setAnswer(found.answer);
    // With AI off since then, the words become the title of the plain fields.
    setFields(plainNow ? { ...EMPTY_FIELDS, title: found.words.trim().slice(0, 220) } : found.fields);
    setCreatedAreaId(found.createdAreaId);
    setByHand(plainNow || found.byHand);
  }

  const area = areas?.find((item) => String(item.id) === areaChoice) ?? null;
  const areaName = areaChoice === NEW_AREA ? newAreaName.trim() : area?.name ?? '';
  const areaReady = areaChoice === NEW_AREA ? newAreaName.trim().length > 0 : area !== null;

  function chooseArea(value: string) {
    setAreaChoice(value);
    setStatement(areas?.find((item) => String(item.id) === value)?.visionStatement ?? '');
    setStatementRequest(null);
  }

  async function wordStatement() {
    if (!token || !sentence.trim() || !areaName) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const draft = await suggestVisionStatement(token, language, { areaName, sentence: sentence.trim() });
      setStatement(draft.statement ?? sentence.trim());
      setStatementRequest(draft.requestId ?? null);
    } catch (wordError) {
      setError(aiFailureText(wordError), () => void wordStatement());
    } finally {
      setBusy(false);
      void aiState.refresh();
    }
  }

  /** DC-FR-15, DC-FR-16: the next question, or the restatement. */
  async function askCoach(given: DreamIntakeAnswer[], suggestAnyway = false) {
    if (!token) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = await dreamIntake(token, language, { areaName: areaName || undefined, words: words.trim(), answers: given, suggestAnyway });
      setAnswers(given);
      setIntakeRequest(result.requestId ?? null);
      if (result.done) {
        setQuestion(null);
        setByHand(false);
        setFields({
          title: result.title ?? words.trim().slice(0, 220),
          whyImportant: result.whyImportant ?? '',
          successDefinition: result.successDefinition ?? '',
          targetDate: result.targetDate ?? null,
          priority: 'MEDIUM',
          dreamType: 'LONG_TERM',
        });
      } else {
        setQuestion(result);
        setAnswer('');
      }
    } catch (askError) {
      setError(aiFailureText(askError), () => void askCoach(given, suggestAnyway));
    } finally {
      setBusy(false);
      void aiState.refresh();
    }
  }

  async function submitAnswer() {
    if (!question?.question || !answer.trim()) {
      return;
    }
    // The answer joins the others only once the assistant has it, so Try again never adds it twice.
    await askCoach([...answers, { question: question.question, answer: answer.trim(), field: question.field ?? null }]);
  }

  /** Without AI, or when the participant prefers: the fields, filled by hand. */
  function writeMyself() {
    setQuestion(null);
    setError('');
    setByHand(true);
    setFields({ ...EMPTY_FIELDS, title: words.trim().slice(0, 220) });
  }

  const saveNumber = useSaveNumber();

  /** "This is right": save the area if needed, then the dream, then open Build my plan. */
  async function saveAndPlan() {
    if (!token || !fields || !fields.title.trim() || !areaReady) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      let areaId = createdAreaId ?? area?.id ?? null;
      if (areaId === null) {
        const created = await createVisionArea(token, {
          name: newAreaName.trim(), visionStatement: statement.trim() || undefined, priority: 'MEDIUM', status: 'ACTIVE',
        }, saveNumber.of('area'));
        areaId = created.id;
        setCreatedAreaId(created.id);
      } else if (area && (area.visionStatement ?? '') !== statement.trim()) {
        await updateVisionArea(token, area.id, {
          name: area.name, description: area.description, visionStatement: statement.trim() || undefined,
          priority: area.priority, letterRank: area.letterRank ?? null, status: area.status,
        });
      }
      const dream = await createDream(token, {
        visionAreaId: areaId,
        title: fields.title.trim(),
        description: words.trim() || undefined,
        whyImportant: fields.whyImportant.trim() || undefined,
        successDefinition: fields.successDefinition.trim() || undefined,
        dreamType: fields.dreamType,
        priority: fields.priority,
        startDate: null,
        targetDate: fields.targetDate ?? undefined,
        status: 'IDEA',
        moonshot: false,
        scheduleMode: 'BOTTOM_UP',
      }, saveNumber.of('dream'));
      draft.clear();
      // V99 (FR-99-22): a person who wanted another form comes back to it.
      if (then.length > 0) {
        navigate(formPath(then[0], then.slice(1)));
        return;
      }
      navigate(`/dreams/${dream.id}/build`, { state: { fromCoach: true } });
    } catch (saveError) {
      setError(errorText(saveError, 'Unable to save your dream.'));
      setBusy(false);
    }
  }

  // V99 (FR-99-17): with AI off, step 2 is the fields themselves.
  // V113: once something was written for the assistant it stays on screen, also when AI can no longer be used.
  const started = words.trim() !== '' || answers.length > 0 || question !== null;
  const plain = aiState.known && !aiReady && !started;
  function openDream() {
    if (plain) {
      setByHand(true);
      setFields((current) => current ?? EMPTY_FIELDS);
    }
    setStage('DREAM');
  }

  // V113 (FR-113-12): AI was allowed on this page, and nothing was filled in yet: the guide starts with the person's words.
  useEffect(() => {
    if (aiReady) {
      setFields((current) => (isEmpty(current) ? null : current));
      setByHand((current) => current && !isEmpty(fields));
    }
  }, [aiReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (patch: Partial<DreamFields>) => setFields((current) => (current ? { ...current, ...patch } : current));

  if (!areas && !loadError) {
    return <PageSection title={tr('Start a dream')} subtitle=""><Loading /></PageSection>;
  }

  if (!areas) {
    return (
      <PageSection title={tr('Start a dream')} subtitle="">
        <ErrorMessage message={loadError} tryAgain onRetry={() => setLoads((current) => current + 1)} />
      </PageSection>
    );
  }

  return (
    <PageSection title={tr('Start a dream')} subtitle={tr('From a dream in your own words to a plan you can follow.')}>
      <Stack spacing={2}>
        {draft.offer && <DraftRestoreBar onRestore={restore} onDiscard={draft.discard} />}
        {/* V99 (NFR-99-02, NFR-99-05): on a phone the names stand below the numbers, so nothing scrolls sideways. */}
        <Stepper activeStep={stage === 'AREA' ? 0 : 1} alternativeLabel={isPhone} sx={{ pb: 1 }}>
          <Step><StepLabel>{tr('Vision area')}</StepLabel></Step>
          <Step><StepLabel>{tr('Dream')}</StepLabel></Step>
          <Step><StepLabel>{tr('Plan')}</StepLabel></Step>
        </Stepper>

        <Card>
          <CardContent>
            {stage === 'AREA' && (
              <Stack spacing={2}>
                <Typography variant="h6" component="h2">{tr('Which part of your life or work is this dream about?')}</Typography>
                <TextField select size="small" label={tr('Vision area')} value={areaChoice} sx={{ maxWidth: 420 }}
                  onChange={(event) => chooseArea(event.target.value)}>
                  {areas.map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.name}</MenuItem>)}
                  <MenuItem value={NEW_AREA}>{tr('A new vision area')}</MenuItem>
                </TextField>
                {areaChoice === NEW_AREA && (
                  <Stack spacing={1}>
                    <TextField size="small" label={tr('Name')} value={newAreaName} required sx={{ maxWidth: 420 }}
                      slotProps={{ htmlInput: { maxLength: 120 } }} onChange={(event) => setNewAreaName(event.target.value)} />
                    {areas.length === 0 && (
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }} aria-label={tr('Starter areas')}>
                        {STARTER_AREA_SUGGESTIONS.map((name) => (
                          <Chip key={name} label={tr(name)} onClick={() => setNewAreaName(tr(name))} variant="outlined" />
                        ))}
                      </Box>
                    )}
                  </Stack>
                )}
                {areaReady && (
                  <Stack spacing={1}>
                    <TextField size="small" label={tr('Vision statement')} value={statement} multiline minRows={2}
                      helperText={statement.trim() ? tr('Keep it, edit it, or clear it to leave it empty for now.')
                        : tr('Optional. What this part of your life looks like when it is going well.')}
                      slotProps={{ htmlInput: { maxLength: 3000 } }} onChange={(event) => setStatement(event.target.value)} />
                    {!statement.trim() && <AiStateLine token={token ?? ''} state={aiState} />}
                    {!statement.trim() && aiReady && (
                      <Box sx={{ display: 'grid', gap: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)' }}>
                        <TextField size="small" label={tr('In one sentence, what do you want this part of your life to look like in a few years?')}
                          value={sentence} multiline slotProps={{ htmlInput: { maxLength: 500 } }}
                          onChange={(event) => setSentence(event.target.value)} />
                        <Box>
                          <Button variant="secondary" disabled={busy || !sentence.trim()} onClick={() => void wordStatement()}>
                            {tr('Word it for me')}
                          </Button>
                        </Box>
                        <AiLeftLine status={aiState.status} />
                      </Box>
                    )}
                    {statementRequest !== null && (
                      <Typography variant="caption" color="text.secondary">
                        {tr('AI suggestion, worded from your sentence. Edit it until it sounds like you.')}
                      </Typography>
                    )}
                    {statementRequest !== null && <SuggestionRating key={statementRequest} token={token ?? ''} requestId={statementRequest} />}
                  </Stack>
                )}
                <Box>
                  <Button disabled={!areaReady || busy || !aiState.known} onClick={openDream}>{tr('Next')}</Button>
                  {/* FR-99-16: the plain form stays. */}
                  <Button variant="text" onClick={() => navigate(`${formPath('dream', then)}${area ? `&parent=${area.id}` : ''}`)}>
                    {tr('Use the form instead')}
                  </Button>
                </Box>
              </Stack>
            )}

            {stage === 'DREAM' && (
              <Stack spacing={2}>
                <Typography variant="h6" component="h2">{tr('What is your dream?')}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {tr('Describe what success looks like. Leave out what might stop you; you will deal with that in the steps.')}
                </Typography>
                {/* FR-99-18, FR-113-11: said once, small, and only here, where AI would help. */}
                <AiStateLine token={token ?? ''} state={aiState} />
                {!plain && !(byHand && !started) && (
                  <TextField label={tr('Your dream, in your own words')} value={words} multiline minRows={3} required
                    disabled={fields !== null || question !== null || answers.length > 0}
                    slotProps={{ htmlInput: { maxLength: 1000 } }} onChange={(event) => setWords(event.target.value)} />
                )}

                {answers.length > 0 && (
                  <Box sx={{ display: 'grid', gap: 1 }}>
                    {answers.map((item, index) => (
                      <Box key={index}>
                        <Typography variant="body2" color="text.secondary">{item.question}</Typography>
                        <Typography variant="body2">{item.answer}</Typography>
                      </Box>
                    ))}
                  </Box>
                )}

                {!fields && !question && (
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {aiReady && <Button disabled={busy || !words.trim()} onClick={() => void askCoach(answers)}>{tr('Help me make it clear')}</Button>}
                    <Button variant={aiReady ? 'secondary' : 'primary'} disabled={busy || !words.trim()} onClick={writeMyself}>
                      {tr('Fill in the details myself')}
                    </Button>
                  </Box>
                )}

                {question?.question && (
                  <Alert severity="info" icon={false}>
                    <Stack spacing={1}>
                      <Typography variant="caption" color="text.secondary">
                        {tr('Question {number} of up to {max}', { number: Math.min(answers.length + 1, MAX_QUESTIONS), max: MAX_QUESTIONS })}
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{question.question}</Typography>
                      {question.field === 'TARGET_DATE' ? (
                        <TextField size="small" type="date" label={tr('Your answer')} value={answer}
                          onChange={(event) => setAnswer(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
                      ) : (
                        <TextField size="small" label={tr('Your answer')} value={answer} multiline minRows={2}
                          slotProps={{ htmlInput: { maxLength: 1000 } }} onChange={(event) => setAnswer(event.target.value)} />
                      )}
                      {question.field === 'TARGET_DATE' && (
                        <Typography variant="caption" color="text.secondary">
                          {tr('Not sure yet? Skip the questions; you can set a date before saving your plan.')}
                        </Typography>
                      )}
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {aiReady ? (
                          <>
                            <Button disabled={busy || !answer.trim()} onClick={() => void submitAnswer()}>{tr('Answer')}</Button>
                            <Button variant="secondary" disabled={busy} onClick={() => void askCoach(answers, true)}>{tr('Skip the questions')}</Button>
                          </>
                        ) : (
                          <Button disabled={busy} onClick={writeMyself}>{tr('Fill in the details myself')}</Button>
                        )}
                      </Box>
                    </Stack>
                  </Alert>
                )}

                {fields && (
                  <Stack spacing={1.5}>
                    {!byHand && (
                      <Alert severity="info" icon={false}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Here is your dream as I understand it. Is that right?')}</Typography>
                        <Typography variant="body2">{tr('Change any word. Nothing is saved until you say it is right.')}</Typography>
                      </Alert>
                    )}
                    <TextField size="small" label={tr('Dream')} value={fields.title} required
                      slotProps={{ htmlInput: { maxLength: 220 } }} onChange={(event) => update({ title: event.target.value })} />
                    <TextField size="small" label={tr('Why it matters')} value={fields.whyImportant} multiline
                      onChange={(event) => update({ whyImportant: event.target.value })} />
                    <TextField size="small" label={tr('What success looks like')} value={fields.successDefinition} multiline
                      onChange={(event) => update({ successDefinition: event.target.value })} />
                    <Box sx={twoColumns}>
                      <DateField label="Target date" value={fields.targetDate} onChange={(value) => update({ targetDate: value })} />
                      <PrioritySelect value={fields.priority} onChange={(value) => update({ priority: value })} />
                      <TextField select size="small" label={tr('Dream type')} value={fields.dreamType}
                        onChange={(event) => update({ dreamType: event.target.value as DreamType })}>
                        {(Object.keys(dreamTypeLabels) as DreamType[]).map((type) => (
                          <MenuItem key={type} value={type}>{dreamTypeLabels[type]}</MenuItem>
                        ))}
                      </TextField>
                    </Box>
                    {intakeRequest !== null && <SuggestionRating key={intakeRequest} token={token ?? ''} requestId={intakeRequest} />}
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Button disabled={busy || !fields.title.trim()} onClick={() => void saveAndPlan()}>{byHand ? tr('Save my dream and plan') : tr('This is right, save it and plan')}</Button>
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      {then.length > 0 ? tr('After that, the form you wanted opens.')
                        : tr('Your dream is saved as an idea, then Build my plan opens at the goals.')}
                    </Typography>
                  </Stack>
                )}

                {(!fields || question) && <AiLeftLine status={aiState.status} />}
                {busy && <Loading />}
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 0.5 }}>{tr('Questions to think about')}</Typography>
                  <Prompts questions={[
                    'What exactly do you want to achieve?',
                    'Why does this matter to you?',
                    'What will success look like?',
                    'When do you want to achieve it?',
                  ]} />
                </Box>
                <Box>
                  <Button variant="secondary" disabled={busy} onClick={() => setStage('AREA')}>{tr('Back')}</Button>
                </Box>
              </Stack>
            )}
            {error && (aiReady || !retry) && <Box sx={{ mt: 2 }}><AiFailed message={error} onRetry={retry ?? undefined} busy={busy} /></Box>}
          </CardContent>
        </Card>
      </Stack>
    </PageSection>
  );
}
