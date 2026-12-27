import { formatDateTime } from '../i18n/formatDate';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { archiveContactLog, listContactLogs, restoreContactLog } from '../api/contactLogApi';
import { listDreams } from '../api/dreamApi';
import { getGoal, listGoals } from '../api/goalApi';
import { listWaitingRequests } from '../api/followUpsDueApi';
import { getStageHistory } from '../api/growthApi';
import { getPartner, restorePartner, updatePartnerStatus } from '../api/partnerApi';
import { getStep, listSteps } from '../api/stepApi';
import { getStory } from '../api/storyApi';
import { getTask } from '../api/taskApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { Button } from '../components/common/Button';
import { Disclosure } from '../components/common/Disclosure';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { LoadFailed } from '../components/common/LoadFailed';
import { isMissing, MissingRecord } from '../components/common/MissingRecord';
import { PhoneLink } from '../components/common/PhoneLink';
import { useRecordsChanged } from '../components/in-place/recordsChanged';
import { useGo } from '../components/in-place/useGo';
import { LogContactDialog } from '../components/partners/ContactLogCard';
import { PersonHistory } from '../components/partners/PersonHistory';
import { nowLines, ownNextAction, type NowLine } from '../components/partners/personPage';
import { showDay } from '../components/support/storyLine';
import { useAnswerDialog } from '../components/support/useAnswerDialog';
import { useSupportDrawer } from '../components/support/useSupportDrawer';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import type { StageHistory } from '../types/growth';
import type { ContactLog, FollowUpDueRow, Goal, Partner, PartnerStage, PartnerStatus, Story, VisionStep } from '../types/vision';
import { INTEGRITY_CHECKLIST_QUESTIONS, offerTypeLabels, partnerMotivatorLabels, partnerSupportTypeLabels } from '../utils/enumLabels';
import { PARTNER_STAGE_LABELS, partnerStage } from '../utils/growthContent';
import { HELP_STATUS_LABELS } from '../utils/helperCategories';
import { workStyleArchetypeLabels } from '../utils/workStyleAssessment';
import { PageSection } from './PageSection';

/** The status each stage is stored as (D-66-5). */
const STAGE_STATUS: Record<PartnerStage, PartnerStatus> = {
  IDENTIFIED: 'TO_CONTACT', CONTACTED: 'CONTACTED', IN_TALKS: 'IN_TALKS', AGREED: 'AGREED', DECLINED: 'DECLINED',
};
const STAGES = Object.keys(STAGE_STATUS) as PartnerStage[];

/** What the page is made of: four requests (NFR-109-02). */
type Person = {
  partner: Partner;
  story: Story;
  contacts: ContactLog[];
  stages: StageHistory | null;
  /** V106 (FR-106-31): the parts of the history that could not be loaded. */
  errors: string[];
  /** V106: the requests to this person that still wait; only decides where "They answered" shows. */
  waiting: FollowUpDueRow[];
};

const reason = (error: unknown, otherwise: string) => (error instanceof Error ? error.message : otherwise);

async function loadPerson(token: string, id: number): Promise<Person> {
  const errors: string[] = [];
  const [partner, story, contacts, stages, waiting] = await Promise.all([
    getPartner(token, id),
    getStory(token, 'partner', id),
    listContactLogs(token, id).catch(() => {
      errors.push(tr('Could not load the contacts.'));
      return [] as ContactLog[];
    }),
    getStageHistory(token, id).catch((error) => {
      errors.push(reason(error, tr('Unable to load stage history.')));
      return null;
    }),
    Promise.resolve().then(() => listWaitingRequests(token)).then((rows) => rows ?? []).catch(() => [] as FollowUpDueRow[]),
  ]);
  return { partner, story, contacts, stages, errors, waiting };
}

/**
 * V109 (FR-109-07, D-109-2): the page of a person answers "where do we stand?" — name and stage, Now, what happened,
 * about them, and, closed at first, the integrity check and the linked work.
 */
export function PartnerDetailPage() {
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const { partnerId } = useParams();
  const navigate = useNavigate();
  const go = useGo();
  const id = Number(partnerId);
  const [person, setPerson] = useState<Person | null>(null);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  const [actionError, setActionError] = useState('');
  const [contactErrors, setContactErrors] = useState<Record<number, string>>({});
  const [places, setPlaces] = useState<{ goals: Goal[]; steps: VisionStep[] } | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const load = useCallback(async () => {
    if (!token || !id) return;
    try {
      const next = await loadPerson(token, id);
      setPerson(next);
      setError('');
    } catch (loadError) {
      setMissing(isMissing(loadError));
      setError(reason(loadError, tr('Unable to load this person.')));
    }
  }, [token, id]);

  useEffect(() => {
    setPerson(null);
    void load();
  }, [load]);
  // FR-109-13: after the form over this page saved, the page shows the new values.
  useRecordsChanged(() => void load());
  const drawer = useSupportDrawer({ onChanged: () => void load() });

  const answering = useAnswerDialog(token, () => void load());

  const archived = person?.partner.archived ?? false;

  /** The steps a logged contact can put its tasks on are read only when the window is asked for. */
  const logContact = useCallback(async () => {
    if (!token) return;
    setActionError('');
    try {
      const [goals, steps] = await Promise.all([listGoals(token), listSteps(token)]);
      setPlaces({ goals, steps });
    } catch (loadError) {
      setActionError(reason(loadError, tr('Something went wrong. Please try again.')));
    }
  }, [token]);

  // V44 (FR-32): "Log contact" from elsewhere opens ?log=1.
  useEffect(() => {
    if (searchParams.get('log') !== '1' || !person) return;
    const next = new URLSearchParams(searchParams);
    next.delete('log');
    setSearchParams(next, { replace: true });
    if (!person.partner.archived) void logContact();
  }, [searchParams, setSearchParams, person, logContact]);

  if (missing) {
    return <PageSection title={tr('Person')} subtitle={tr('Where you stand with this person.')}><MissingRecord kind="partner" /></PageSection>;
  }
  if (error && !person) {
    return (
      <PageSection title={tr('Person')} subtitle={tr('Where you stand with this person.')}>
        <ErrorMessage message={error} onRetry={() => void load()} />
        <Button type="button" onClick={() => navigate('/partners')}>{tr('Back to people')}</Button>
      </PageSection>
    );
  }
  if (!person || !token) {
    return <PageSection title={tr('Person')} subtitle={tr('Where you stand with this person.')}><Loading /></PageSection>;
  }

  const { partner, story } = person;
  const lines = nowLines(story, partner.id);
  const own = ownNextAction(story, partner.id);
  const toAsk = lines.find((line) => line.status === 'TO_ASK');
  const editPath = `/partners?edit=${partner.id}`;

  async function setStatus(status: PartnerStatus) {
    await updatePartnerStatus(token as string, partner.id, status);
    await load();
  }

  /** FR-109-14: the stage is changed here, and can be taken back. BR-109-5: Undo writes the history as a change. */
  async function chooseStage(stage: PartnerStage) {
    if (stage === partnerStage(partner.status)) return;
    setActionError('');
    const before = partner.status;
    try {
      await setStatus(STAGE_STATUS[stage]);
      showToast(tr('{name} is now {stage}.', { name: partner.name, stage: tr(PARTNER_STAGE_LABELS[stage]) }), {
        action: {
          label: tr('Undo'),
          onClick: () => void setStatus(before).catch((undoError) => setActionError(reason(undoError, tr('Something went wrong. Please try again.')))),
        },
      });
    } catch (changeError) {
      setActionError(reason(changeError, tr('Something went wrong. Please try again.')));
    }
  }

  async function restore() {
    setActionError('');
    try {
      await restorePartner(token as string, partner.id);
      showToast(tr('{name} was restored.', { name: partner.name }));
      await load();
    } catch (restoreError) {
      setActionError(reason(restoreError, tr('Something went wrong. Please try again.')));
    }
  }

  /** FR-109-16: archiving offers Undo; a refusal is said beside the contact. */
  async function archiveContact(contact: ContactLog) {
    setContactErrors(({ [contact.id]: _gone, ...rest }) => rest);
    const failed = (cause: unknown) => setContactErrors((current) => ({
      ...current, [contact.id]: reason(cause, tr('Something went wrong. Please try again.')),
    }));
    try {
      await archiveContactLog(token as string, contact.id);
      await load();
      showToast(tr('The contact was archived.'), {
        action: {
          label: tr('Undo'),
          onClick: () => void restoreContactLog(token as string, contact.id).then(load).catch((cause) => {
            setActionError(reason(cause, tr('Something went wrong. Please try again.')));
          }),
        },
      });
    } catch (archiveError) {
      failed(archiveError);
    }
  }

  function ask(line: NowLine) {
    go(`/communication?create=message&partnerId=${partner.id}&helperId=${line.helperId}&obstacleId=${line.obstacleId}`);
  }

  const stateOf = (line: NowLine) => (line.status === 'ASKED' && line.askedOn
    ? tr('Asked on {date}', { date: showDay(line.askedOn) })
    : HELP_STATUS_LABELS[line.status]);
  const nextOf = (next: { title: string; date?: string | null }) => (
    next.date ? tr('Next: {title}, {date}', { title: next.title, date: showDay(next.date) }) : tr('Next: {title}', { title: next.title })
  );

  return (
    <PageSection title={`${partner.name} (${partner.code})`} subtitle={tr('Where you stand with this person.')}>
      <Link to="/partners">{tr('← Back to people')}</Link>
      <div className="person-bar">
        {archived ? (
          <>
            <Chip size="small" variant="outlined" label={tr('Archived')} />
            <span>{tr(PARTNER_STAGE_LABELS[partnerStage(partner.status)])}</span>
            <Button type="button" variant="secondary" onClick={() => void restore()}>{tr('Restore')}</Button>
          </>
        ) : (
          <>
            <FormControl size="small">
              <Select SelectDisplayProps={{ 'aria-label': tr('Stage') }} value={partnerStage(partner.status)}
                onChange={(event) => void chooseStage(event.target.value as PartnerStage)}>
                {STAGES.map((stage) => <MenuItem key={stage} value={stage}>{tr(PARTNER_STAGE_LABELS[stage])}</MenuItem>)}
              </Select>
            </FormControl>
            {/* FR-109-09: the one solid button follows the state. */}
            {toAsk
              ? <Button type="button" onClick={() => ask(toAsk)}>{tr('Ask {name}', { name: partner.name })}</Button>
              : <Button type="button" onClick={() => go(`/communication?create=message&partnerId=${partner.id}`)}>{tr('Write a message')}</Button>}
            {toAsk && (
              <Button type="button" variant="secondary" onClick={() => go(`/communication?create=message&partnerId=${partner.id}`)}>
                {tr('Write a message')}
              </Button>
            )}
            <Button type="button" variant="secondary" onClick={() => void logContact()}>{tr('Log contact')}</Button>
            <Button type="button" variant="secondary" onClick={() => go(editPath)}>{tr('Edit')}</Button>
          </>
        )}
      </div>
      {actionError && <ErrorMessage message={actionError} />}
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}

      <section className="person-section" aria-labelledby="person-now">
        <h2 id="person-now">{tr('Now')}</h2>
        {lines.length === 0 ? (
          <p className="record-empty">{tr('Not linked to an obstacle yet.')}</p>
        ) : (
          <ul className="person-now">
            {lines.map((line) => (
              <li key={line.obstacleId}>
                <button type="button" className="link-button" onClick={() => drawer.open('obstacle', line.obstacleId)}>{line.title}</button>
                {' · '}<strong>{stateOf(line)}</strong>
                {line.next ? ` · ${nextOf(line.next)}` : ''}
              </li>
            ))}
          </ul>
        )}
        {own && <p className="record-empty">{nextOf(own)}</p>}
      </section>

      <PersonHistory
        messages={story.messages.filter((message) => message.partnerId === partner.id)}
        contacts={person.contacts}
        stages={person.stages}
        errors={person.errors}
        contactErrors={contactErrors}
        readOnly={archived}
        onOpenMessage={(messageId) => drawer.open('message', messageId)}
        onArchiveContact={(contact) => void archiveContact(contact)}
        onRetry={() => void load()}
        waiting={person.waiting}
        onAnswered={(message) => answering.answer({
          target: { messageId: message.id }, who: partner.name, about: message.subject,
          partnerId: partner.id,
          obstacleId: person.waiting.find((row) => row.messageId === message.id)?.obstacleId,
        })}
      />

      <About partner={partner} onAdd={archived ? undefined : () => go(editPath)} />
      {(partner.supportType === 'FINANCIAL' || partner.supportType === 'TECHNICAL') && <Vetting partner={partner} />}
      <LinkedWork token={token} partner={partner} />

      {drawer.drawer}
      {answering.dialog}
      {places && (
        <LogContactDialog token={token} partner={partner} goals={places.goals} steps={places.steps}
          defaultStepId={partner.relatedStepId ?? null} owner={user?.fullName ?? ''} onClose={() => setPlaces(null)}
          onSaved={(saved, moved) => {
            setPlaces(null);
            const tasks = saved.points.filter((point) => point.taskId).length;
            const logged = tasks > 0 ? tr('Contact logged; {count} task(s) added.', { count: tasks }) : tr('Contact logged.');
            // V48 (FR-48-14): say when the partner's status changed with it.
            showToast(moved ? `${logged} ${tr('{name} is now Contacted.', { name: partner.name })}` : logged);
            void load();
          }} />
      )}
    </PageSection>
  );
}

function Rows({ rows }: Readonly<{ rows: { label: string; value: string; phone?: boolean }[] }>) {
  return (
    <div className="status-grid">
      {rows.map((row) => (
        <div className="status-row" key={row.label}>
          <Typography variant="body2" color="text.secondary">{row.label}</Typography>
          <Typography variant="body2" sx={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{row.phone ? <PhoneLink phone={row.value} /> : row.value}</Typography>
        </div>
      ))}
    </div>
  );
}

/** FR-70-13: only the details that are filled in; Add details opens the form for the rest. */
function About({ partner, onAdd }: Readonly<{ partner: Partner; onAdd?: () => void }>) {
  const all: { label: string; value: string | null | undefined; phone?: boolean }[] = [
    { label: tr('Support Type'), value: partnerSupportTypeLabels[partner.supportType] },
    { label: tr('Role'), value: partner.role },
    { label: tr('Organization'), value: partner.organization },
    { label: tr('Email'), value: partner.email },
    { label: tr('Phone'), value: partner.phone, phone: true },
    { label: tr('Strength'), value: partner.strength },
    { label: tr('They bring'), value: partner.brings },
    { label: tr('I offer'), value: partner.iOffer },
    { label: tr('Offer Type'), value: partner.offerType ? offerTypeLabels[partner.offerType] : null },
    { label: tr('Primary Motivator'), value: partner.primaryMotivator ? partnerMotivatorLabels[partner.primaryMotivator] : null },
    { label: tr('Work Style'), value: partner.workStyleType ? workStyleArchetypeLabels[partner.workStyleType] : null },
    { label: tr('Notes'), value: partner.notes },
  ];
  const rows = all.filter((row): row is { label: string; value: string; phone?: boolean } => Boolean(row.value?.trim()));
  return (
    <section className="person-section" aria-labelledby="person-about">
      <div className="person-section__head">
        <h2 id="person-about">{tr('About {name}', { name: partner.name })}</h2>
        {onAdd && rows.length < 4 && <Button type="button" variant="text" onClick={onAdd}>{tr('Add details')}</Button>}
      </div>
      <Rows rows={rows} />
    </section>
  );
}

/** FR-50.3: an audit trail of the integrity check, whether or not anything was flagged. */
function Vetting({ partner }: Readonly<{ partner: Partner }>) {
  const [open, setOpen] = useState(false);
  const flagged = INTEGRITY_CHECKLIST_QUESTIONS.filter((question) => partner[question.key]).map((question) => question.label);
  return (
    <Disclosure label={tr('Integrity check')} open={open} onToggle={setOpen}>
      <div className="field-full">
        <Rows rows={[
          { label: tr('Vetted'), value: partner.vettedAt ? formatDateTime(new Date(partner.vettedAt)) : tr('Not yet vetted') },
          { label: tr('Concerns flagged'), value: flagged.length > 0 ? flagged.join('; ') : tr('None') },
          ...(partner.riskOverrideNote ? [{ label: tr('Why proceeded anyway'), value: partner.riskOverrideNote }] : []),
        ]} />
      </div>
    </Disclosure>
  );
}

type Linked = { label: string; name: string; to: string };

/** Only the records this person is linked to are read, and only when the section is opened (NFR-109-02). */
async function linkedWork(token: string, partner: Partner): Promise<Linked[]> {
  const [areas, dreams, goal, step, task] = await Promise.all([
    partner.relatedVisionAreaId ? listVisionAreas(token) : Promise.resolve([]),
    partner.relatedDreamId ? listDreams(token) : Promise.resolve([]),
    partner.relatedGoalId ? getGoal(token, partner.relatedGoalId) : Promise.resolve(null),
    partner.relatedStepId ? getStep(token, partner.relatedStepId) : Promise.resolve(null),
    partner.relatedTaskId ? getTask(token, partner.relatedTaskId) : Promise.resolve(null),
  ]);
  const area = areas.find((item) => item.id === partner.relatedVisionAreaId);
  const dream = dreams.find((item) => item.id === partner.relatedDreamId);
  return [
    area && { label: tr('Vision Area'), name: area.name, to: `/dreams?visionAreaId=${area.id}` },
    dream && { label: tr('Dream'), name: dream.title, to: `/dreams/${dream.id}` },
    goal && { label: tr('Goal'), name: goal.title, to: `/steps?goalId=${goal.id}` },
    step && { label: tr('Step'), name: step.title, to: `/tasks?stepId=${step.id}` },
    task && { label: tr('Task'), name: task.title, to: `/tasks?stepId=${task.stepId}` },
  ].filter((item): item is Linked => Boolean(item));
}

function LinkedWork({ token, partner }: Readonly<{ token: string; partner: Partner }>) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Linked[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    linkedWork(token, partner).then(setItems).catch(() => setError(tr('Could not load the linked work.')));
  }, [token, partner]);
  useEffect(() => {
    if (open) load();
  }, [open, load]);
  return (
    <Disclosure label={tr('Linked work')} open={open} onToggle={setOpen}>
      <div className="field-full">
        {error && <LoadFailed text={error} onRetry={load} />}
        {!items && !error && <Loading />}
        {items?.length === 0 && <p className="record-empty">{tr('Not linked to any work item yet.')}</p>}
        {items && items.length > 0 && (
          <div className="status-grid">
            {items.map((item) => (
              <div className="status-row" key={item.label}>
                <Typography variant="body2" color="text.secondary">{item.label}</Typography>
                <Link to={item.to}>{item.name}</Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </Disclosure>
  );
}
