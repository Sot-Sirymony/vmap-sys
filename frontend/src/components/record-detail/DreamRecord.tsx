import { useRef, useState } from 'react';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { archiveDream, setDreamProgress, updateDream } from '../../api/dreamApi';
import { markCurrentDream } from '../../api/growthApi';
import { applyRecordChanges, undoRecordChanges } from '../../api/recordChangeApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { Dream, DreamStatus, DreamType, Priority, ScheduleMode } from '../../types/vision';
import { nudgeContributionForDream } from '../../utils/contributionNudge';
import { dreamRequest } from '../../utils/entityRequests';
import {
  communicationStatusLabels, dreamStatusLabels, dreamTypeLabels, EMPTY_DECISION_ANSWERS, priorityLabels, scheduleModeLabels, severityLabels,
  type DecisionChecklistKey,
} from '../../utils/enumLabels';
import { failureText } from '../../utils/formErrors';
import { stageWords } from '../../utils/growthContent';
import { refusalText } from '../../utils/recordChanges';
import { safeHttpUrl } from '../../utils/safeUrl';
import { byStepOrder } from '../../utils/taskOrder';
import { isInView, offered } from '../../utils/visibility';
import { OutcomeOnlyHint } from '../coaching/OutcomeOnlyHint';
import { ArchivedBelowNotice } from '../common/ArchivedBelowNotice';
import { Button } from '../common/Button';
import { DreamsIcon } from '../common/concept-icons';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { MissingRecord } from '../common/MissingRecord';
import { ProgressBar } from '../common/ProgressBar';
import { RecordCode } from '../common/RecordCode';
import { RelativeDate } from '../common/RelativeDate';
import { StatusBadge } from '../common/StatusBadge';
import { DecisionQuestions } from '../forms/DreamFormFields';
import { PlaceLink } from '../in-place/PlaceLink';
import { useGo } from '../in-place/useGo';
import { announceResume } from '../move/resumeOffer';
import { useMoveWindow } from '../move/useMoveWindow';
import { obstacleHelpLine } from '../who-can-help/personHelpStatus';
import { DreamComments } from '../vision-map/DreamComments';
import { rankInput, type Row } from './planFields';
import { RecordAudit } from './RecordAudit';
import { RecordDateInput } from './RecordDateInput';
import { onPhone, RecordPanel, RecordRows } from './RecordPanel';
import { useRecordPlan } from './recordPlan';
import { RecordProgress } from './RecordProgress';
import { besides, RecordText, TopRecordWindow, type TopRecordProps } from './TopRecordWindow';
import { useRecordSaving } from './useRecordSaving';

// Only the Archive action archives.
const STATUSES = Object.keys(dreamStatusLabels).filter((status) => status !== 'ARCHIVED');
const DECISIONS = Object.keys(EMPTY_DECISION_ANSWERS) as DecisionChecklistKey[];

/** FR-55.1: a high-priority moonshot dream becomes Active for the first time. The server also takes two linked advisors. */
function asksDecision(dream: Dream) {
  return dream.status === 'ACTIVE' && dream.moonshot && !dream.decisionGateClearedAt && ['HIGH', 'CRITICAL'].includes(dream.priority);
}

/** V142 (FR-142-05, FR-142-06): the window of a dream, like that of a goal. */
export function DreamRecord({ id, token, onClose, onChanged, kept, expanded, onExpand, closeGuard }: TopRecordProps) {
  const { showToast } = useToast();
  const go = useGo();
  const { plan, error, load } = useRecordPlan(token, 'dream', id, kept);
  const [viewing, setViewing] = useState(false);
  const window = useRef<HTMLElement>(null);
  const record = plan?.dreams.find((item) => item.id === id) ?? null;
  const mover = useMoveWindow(token, () => afterSave());
  const saving = useRecordSaving<Dream>({
    name: `dream-${id}`, record, off: Boolean(record?.archived), window, send, onClose, closeGuard,
  });
  const { changes, change, dirty, sent } = saving.draft;

  async function afterSave() {
    await load();
    onChanged?.();
  }

  /** What follows a change of status, however it was made. */
  function afterStatus(before: Dream, status: DreamStatus | undefined) {
    announceResume(before, { status });
    if (status === 'COMPLETED' && before.status !== 'COMPLETED') void nudgeContributionForDream({ token, dreamId: id, showToast, navigate: go });
  }

  /** The fields in one request, and the progress in its own; what was saved is no longer a change, also when the second is refused. */
  async function send({ progressPercent, ...fields }: Partial<Dream>) {
    if (!record) return;
    let done: Partial<Dream> = {};
    try {
      if (Object.keys(fields).length > 0) {
        const next = { ...record, ...fields };
        await updateDream(token, id, { ...dreamRequest(next), moonshotVision: next.moonshot ? next.moonshotVision : undefined });
        done = fields;
      }
      if (progressPercent !== undefined && progressPercent !== null) {
        await setDreamProgress(token, id, Number(progressPercent));
        done = { ...done, progressPercent };
      }
    } finally {
      await afterSave();
      sent(done);
    }
    afterStatus(record, fields.status);
  }

  async function changeStatus(next: DreamStatus) {
    if (!record) return;
    // The questions before Active, and a reason that is typed but not saved, go with Save changes.
    if (asksDecision({ ...record, ...changes, status: next }) || (record.status === 'IDEA' && 'whyImportant' in changes)) {
      change({ status: next });
      return;
    }
    const refused = (caught: unknown) => showToast(failureText(caught, tr('Could not change the status.')), { kind: 'error' });
    try {
      const [result] = await applyRecordChanges(token, [{ kind: 'DREAM', id, field: 'STATUS', from: record.status, to: next }]);
      if (!result.saved) throw new Error(result.reason ?? refusalText(result, (value) => dreamStatusLabels[value as DreamStatus] ?? value));
      if ('status' in changes) sent({ status: changes.status });
      await afterSave();
      const { undo } = result;
      showToast(tr('Status changed to {status}.', { status: dreamStatusLabels[next] }), {
        untilPageChange: true,
        action: undo ? { label: tr('Undo'), onClick: () => void undoRecordChanges(token, [undo]).then(afterSave).catch(refused) } : undefined,
      });
      afterStatus(record, next);
    } catch (caught) {
      refused(caught);
    }
  }

  if (error) return <div className="record-detail record-detail--message"><ErrorMessage message={error} /></div>;
  if (!plan) return <div className="record-detail record-detail--message"><Loading /></div>;
  if (!record) {
    return (
      <div className="record-detail record-detail--message">
        <MissingRecord kind="dream"><Button type="button" variant="secondary" onClick={onClose}>{tr('Close')}</Button></MissingRecord>
      </div>
    );
  }

  const shown: Dream = { ...record, ...changes };
  const locked = viewing || record.archived;
  const area = plan.areas.find((item) => item.id === record.visionAreaId);
  const goals = plan.goals.filter((goal) => goal.dreamId === id && !goal.archived && (isInView(goal) || !isInView(record))).sort(byStepOrder);
  const obstacles = plan.obstacles.filter((item) => !item.archived && item.relatedDreamId === id);
  const partners = plan.partners.filter((item) => !item.archived && item.relatedDreamId === id);
  const messages = plan.messages.filter((item) => !item.archived && item.relatedDreamId === id);
  const picture = safeHttpUrl(shown.imageUrl);

  const choice = <T extends string>(label: string, value: T, labels: Partial<Record<T, string>>, onChange: (next: T) => void): Row => ({
    label,
    value: (
      <FormControl size="small" fullWidth>
        <Select SelectDisplayProps={{ 'aria-label': label }} value={value} disabled={locked} onChange={(event) => onChange(event.target.value as T)}>
          {(Object.entries(labels) as [T, string][]).map(([option, text]) => <MenuItem key={option} value={option}>{text}</MenuItem>)}
        </Select>
      </FormControl>
    ),
  });
  const date = (label: string, name: 'startDate' | 'targetDate'): Row => ({
    label, value: <RecordDateInput label={label} value={shown[name]} disabled={locked} onChange={(next) => change({ [name]: next || undefined })} />,
  });
  const areaNames = Object.fromEntries(offered(plan.areas.filter((item) => !item.archived || item.id === record.visionAreaId), shown.visionAreaId)
    .map((item) => [String(item.id), item.name]));

  const details: Row[] = [
    choice(tr('Vision Area'), String(shown.visionAreaId), areaNames, (next) => change({ visionAreaId: Number(next) })),
    choice<Priority>(tr('Priority'), shown.priority, priorityLabels, (priority) => change({ priority })),
    choice<DreamType>(tr('Type'), shown.dreamType, dreamTypeLabels, (dreamType) => change({ dreamType })),
    date(tr('Start date'), 'startDate'),
    date(tr('Target date'), 'targetDate'),
    {
      label: tr('Progress'),
      value: <RecordProgress token={token} kind="dream" record={shown} plan={plan} locked={locked}
        onChange={(progressPercent) => change({ progressPercent })} onChanged={afterSave} />,
    },
    { label: tr('Rank'), value: rankInput(tr('Rank'), shown.letterRank, locked, (letterRank) => change({ letterRank })) },
    { ...choice<ScheduleMode>(tr('Target date scheduling'), shown.scheduleMode, scheduleModeLabels, (scheduleMode) => change({ scheduleMode })), wide: true },
  ];

  const moonshot: Row[] = [{
    label: tr('Moonshot dream'),
    value: (
      <select className="record-field-input" aria-label={tr('Moonshot dream')} value={shown.moonshot ? 'yes' : 'no'} disabled={locked}
        onChange={(event) => change({ moonshot: event.target.value === 'yes' })}>
        <option value="no">{tr('No')}</option>
        <option value="yes">{tr('Yes')}</option>
      </select>
    ),
  }];

  return (
    <TopRecordWindow kind="dream" token={token} record={record} kindLabel={tr('Dream')} icon={DreamsIcon}
      path={area && <PlaceLink from={record.code} to={`/vision-areas?open=${area.id}`}>{area.name}</PlaceLink>}
      title={{ label: tr('Title'), value: shown.title, maxLength: 220, onChange: (title) => change({ title }) }}
      status={{ value: shown.status, labels: dreamStatusLabels, options: STATUSES, onChange: (next) => void changeStatus(next as DreamStatus) }}
      priority={shown.priority} saving={{ ...saving, dirty }} viewing={viewing} onViewing={setViewing}
      beside={besides(plan.dreams.filter((item) => item.visionAreaId === record.visionAreaId), record)}
      link={{ label: tr('Open the map'), to: `/dreams/${id}` }}
      more={[
        { label: tr('Open the map'), to: `/dreams/${id}` },
        { label: tr('View goals'), to: `/goals?dreamId=${id}` },
        ...(record.archived ? [] : [{ label: tr('Move dates…'), onClick: () => mover.open({ kind: 'DREAM', id, title: record.title }) }]),
        ...(record.archived || record.current ? [] : [{
          label: tr('Make this my current dream'),
          onClick: () => void markCurrentDream(token, id).then(afterSave)
            .catch((caught: unknown) => showToast(failureText(caught, tr('Could not save. Please try again.')), { kind: 'error' })),
        }]),
      ]}
      quickAdd={[
        { label: tr('Goal'), to: `/goals?create=goal&parent=${id}` },
        { label: tr('Partner'), to: `/partners?create=partner&relatedDreamId=${id}` },
        { label: tr('Message'), to: `/communication?create=message&dreamId=${id}` },
      ]}
      sheet={[
        { key: 'visionArea', label: tr('Vision Area'), value: area?.name },
        { key: 'status', label: tr('Status'), value: dreamStatusLabels[shown.status] },
        { key: 'priority', label: tr('Priority'), value: priorityLabels[shown.priority] },
        { key: 'startDate', label: tr('Start date'), value: shown.startDate },
        { key: 'targetDate', label: tr('Target date'), value: shown.targetDate },
        { key: 'description', label: tr('Description'), value: shown.description },
        { key: 'whyImportant', label: tr('Why Important'), value: shown.whyImportant },
        { key: 'successDefinition', label: tr('Success Definition'), value: shown.successDefinition },
      ]}
      onArchive={() => archiveDream(token, id)} onSaved={afterSave} windowRef={window} onClose={onClose} expanded={expanded} onExpand={onExpand}
      main={(
        <>
          {!record.archived && <ArchivedBelowNotice token={token} kind="DREAM" id={id} dreamId={id} onChanged={afterSave} />}
          {!locked && asksDecision(shown) && (
            <DecisionQuestions decisions={Object.fromEntries(DECISIONS.map((key) => [key, shown[key] ?? null])) as Record<DecisionChecklistKey, boolean | null>}
              onDecisions={(answers) => change(answers)} />
          )}
          <RecordText icon heading={tr('Description')} value={shown.description} maxLength={3000} readOnly={locked} onChange={(description) => change({ description })} />
          <RecordText heading={tr('Why Important')} value={shown.whyImportant} maxLength={3000} readOnly={locked} onChange={(whyImportant) => change({ whyImportant })} />
          <RecordText heading={tr('Success Definition')} value={shown.successDefinition} maxLength={3000} readOnly={locked}
            onChange={(successDefinition) => change({ successDefinition })} />
          {!locked && <OutcomeOnlyHint level="dream" texts={[shown.title, shown.description, shown.successDefinition]} recordKey={`dream-${id}`} />}
          {goals.length > 0 && (
            <section className="record-section">
              <h2>{tr('Goals')}</h2>
              <table className="record-children">
                <thead>
                  <tr>
                    <th scope="col">{tr('No.')}</th>
                    <th scope="col">{tr('Code')}</th>
                    <th scope="col">{tr('Title')}</th>
                    <th scope="col">{tr('Status')}</th>
                    <th scope="col">{tr('Target date')}</th>
                    <th scope="col">{tr('Progress')}</th>
                  </tr>
                </thead>
                <tbody>
                  {goals.map((goal, at) => (
                    <tr key={goal.id}>
                      <td>{at + 1}</td>
                      <td><RecordCode code={goal.code} /></td>
                      <td><PlaceLink from={record.code} to={`/goals/${goal.id}`}>{goal.title}</PlaceLink></td>
                      <td><StatusBadge status={goal.status} /></td>
                      <td>{goal.targetDate ? <RelativeDate date={goal.targetDate} completed={goal.status === 'COMPLETED'} /> : '—'}</td>
                      <td><ProgressBar value={Number(goal.progressPercent)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          <DreamComments token={token} dream={{ id, archived: locked }} inRecord />
        </>
      )}
      side={(
        <>
          <RecordPanel title={tr('Details')} startsOpen={!onPhone()}><RecordRows rows={details} /></RecordPanel>
          <RecordPanel title={tr('Moonshot and picture')} startsOpen={!onPhone() && (record.moonshot || Boolean(picture))}>
            <RecordRows rows={[
              ...moonshot,
              ...(shown.moonshot ? [{
                label: tr('Moonshot vision'), wide: true,
                value: <textarea className="record-field-input" rows={3} maxLength={3000} aria-label={tr('Moonshot vision')} value={shown.moonshotVision ?? ''} disabled={locked}
                  onChange={(event) => change({ moonshotVision: event.target.value })} />,
              }] : []),
              {
                label: tr('Visual anchor (image link)'), wide: true,
                value: (
                  <>
                    <input type="url" className="record-field-input" aria-label={tr('Visual anchor (image link)')} maxLength={2048}
                      value={shown.imageUrl ?? ''} disabled={locked} onChange={(event) => change({ imageUrl: event.target.value })} />
                    {picture && <img key={picture} src={picture} alt="" loading="lazy" className="record-picture" onError={(event) => { event.currentTarget.hidden = true; }} />}
                  </>
                ),
              },
            ]} />
          </RecordPanel>
          <RecordPanel title={tr('Obstacles')} count={obstacles.length}>
            {obstacles.length === 0 ? <p className="record-empty">{tr('No obstacles.')}</p> : (
              <ul className="record-panel-list">
                {obstacles.map((obstacle) => (
                  <li key={obstacle.id}>
                    <PlaceLink from={record.code} to={`/obstacles/${obstacle.id}`}>{obstacle.title}</PlaceLink>
                    <span className="record-panel-meta">{severityLabels[obstacle.severity]} · {obstacleHelpLine(obstacle.helpers ?? [])}</span>
                  </li>
                ))}
              </ul>
            )}
          </RecordPanel>
          <RecordPanel title={tr('Partners and messages')} count={partners.length + messages.length}>
            {partners.length + messages.length === 0 ? <p className="record-empty">{tr('No partners or messages linked.')}</p> : (
              <ul className="record-panel-list">
                {partners.map((partner) => (
                  <li key={`p-${partner.id}`}>
                    <PlaceLink from={record.code} to={`/partners/${partner.id}`}>{partner.name}</PlaceLink>
                    <span className="record-panel-meta">{stageWords(partner.status)}</span>
                  </li>
                ))}
                {messages.map((message) => (
                  <li key={`m-${message.id}`}>
                    <PlaceLink from={record.code} to={`/communication/${message.id}`}>{message.subject || tr('Message')}</PlaceLink>
                    <span className="record-panel-meta">{communicationStatusLabels[message.status]}</span>
                  </li>
                ))}
              </ul>
            )}
          </RecordPanel>
          <RecordAudit createdAt={record.createdAt} updatedAt={record.updatedAt} />
        </>
      )}
    >
      {mover.window}
    </TopRecordWindow>
  );
}
