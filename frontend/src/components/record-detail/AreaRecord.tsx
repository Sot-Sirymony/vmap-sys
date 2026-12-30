import { useRef, useState } from 'react';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { archiveVisionArea, updateVisionArea, updateVisionAreaStatus } from '../../api/visionAreaApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { LifecycleStatus, Priority, VisionArea } from '../../types/vision';
import { areaSummary, NO_AREA_NUMBERS } from '../../utils/areaSummary';
import { areaRequest } from '../../utils/entityRequests';
import { lifecycleStatusLabels, priorityLabels } from '../../utils/enumLabels';
import { failureText } from '../../utils/formErrors';
import { byStepOrder } from '../../utils/taskOrder';
import { isInView } from '../../utils/visibility';
import { Button } from '../common/Button';
import { VisionAreasIcon } from '../common/concept-icons';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { MissingRecord } from '../common/MissingRecord';
import { ProgressBar } from '../common/ProgressBar';
import { RecordCode } from '../common/RecordCode';
import { RelativeDate } from '../common/RelativeDate';
import { StatusBadge } from '../common/StatusBadge';
import { PlaceLink } from '../in-place/PlaceLink';
import { explainProgress } from '../progress/progressParts';
import { rankInput, type Row } from './planFields';
import { onPhone, RecordPanel, RecordRows } from './RecordPanel';
import { useRecordPlan } from './recordPlan';
import { besides, RecordText, TopRecordWindow, type TopRecordProps } from './TopRecordWindow';
import { useRecordSaving } from './useRecordSaving';

// FR-95-28: only the Archive action archives.
const STATUSES = Object.keys(lifecycleStatusLabels).filter((status) => status !== 'ARCHIVED');

/** V142 (FR-142-07): the window of a vision area, like that of a goal. */
export function AreaRecord({ id, token, onClose, onChanged, kept, expanded, onExpand, closeGuard }: TopRecordProps) {
  const { showToast } = useToast();
  const { plan, error, load } = useRecordPlan(token, 'area', id, kept);
  const [viewing, setViewing] = useState(false);
  const window = useRef<HTMLElement>(null);
  const record = plan?.areas.find((item) => item.id === id) ?? null;
  const saving = useRecordSaving<VisionArea>({
    name: `area-${id}`, record, off: Boolean(record?.archived), window, send, onClose, closeGuard,
  });
  const { changes, change, dirty, sent } = saving.draft;

  async function afterSave() {
    await load();
    onChanged?.();
  }

  async function send(fields: Partial<VisionArea>) {
    if (!record) return;
    let done: Partial<VisionArea> = {};
    try {
      await updateVisionArea(token, id, areaRequest({ ...record, ...fields }));
      done = fields;
    } finally {
      await afterSave();
      sent(done);
    }
  }

  async function changeStatus(next: LifecycleStatus) {
    if (!record) return;
    const before = record.status;
    const refused = (caught: unknown) => showToast(failureText(caught, tr('Could not change the status.')), { kind: 'error' });
    try {
      await updateVisionAreaStatus(token, id, next);
      await afterSave();
      showToast(tr('Status changed to {status}.', { status: lifecycleStatusLabels[next] }), {
        untilPageChange: true,
        // The half-archived word of before V95 is not brought back (FR-95-30).
        action: before === 'ARCHIVED' ? undefined
          : { label: tr('Undo'), onClick: () => void updateVisionAreaStatus(token, id, before).then(afterSave).catch(refused) },
      });
    } catch (caught) {
      refused(caught);
    }
  }

  if (error) return <div className="record-detail record-detail--message"><ErrorMessage message={error} /></div>;
  if (!plan) return <div className="record-detail record-detail--message"><Loading /></div>;
  if (!record) {
    return (
      <div className="record-detail record-detail--message">
        <MissingRecord kind="area"><Button type="button" variant="secondary" onClick={onClose}>{tr('Close')}</Button></MissingRecord>
      </div>
    );
  }

  const shown: VisionArea = { ...record, ...changes };
  const locked = viewing || record.archived;
  const dreams = plan.dreams.filter((dream) => dream.visionAreaId === id && !dream.archived && (isInView(dream) || !isInView(record))).sort(byStepOrder);
  const numbers = areaSummary(plan.dreams, plan.goals).get(id) ?? NO_AREA_NUMBERS;

  const details: Row[] = [
    {
      label: tr('Priority'),
      value: (
        <FormControl size="small" fullWidth>
          <Select SelectDisplayProps={{ 'aria-label': tr('Priority') }} value={shown.priority} disabled={locked}
            onChange={(event) => change({ priority: event.target.value as Priority })}>
            {(Object.entries(priorityLabels) as [Priority, string][]).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
          </Select>
        </FormControl>
      ),
    },
    { label: tr('Rank'), value: rankInput(tr('Rank'), shown.letterRank, locked, (letterRank) => change({ letterRank })) },
    // Worked out from what is under it (FR-95-07, FR-95-08), so not typed here.
    { label: tr('Goals'), value: <span>{numbers.goals}</span> },
    { label: tr('Progress'), value: numbers.progress === null ? <span>—</span> : <span className="record-progress">{numbers.progress}%<ProgressBar value={numbers.progress} /></span> },
    { label: tr('Next target'), value: numbers.nextTarget ? <RelativeDate date={numbers.nextTarget} /> : <span>—</span> },
  ];

  return (
    <TopRecordWindow kind="area" token={token} record={record} kindLabel={tr('Vision Area')} icon={VisionAreasIcon}
      title={{ label: tr('Name'), value: shown.name, maxLength: 160, onChange: (name) => change({ name }) }}
      status={{ value: shown.status, labels: lifecycleStatusLabels, options: STATUSES, onChange: (next) => void changeStatus(next as LifecycleStatus) }}
      priority={shown.priority} saving={{ ...saving, dirty }} viewing={viewing} onViewing={setViewing}
      beside={besides(plan.areas, record).map((area) => ({ id: area.id, title: area.name }))}
      link={{ label: tr('View dreams'), to: `/dreams?visionAreaId=${id}` }}
      more={[
        { label: tr('View dreams'), to: `/dreams?visionAreaId=${id}` },
        ...(record.archived ? [] : [{ label: tr('Plan a dream in this area'), to: `/plan/new?areaId=${id}` }]),
      ]}
      quickAdd={[{ label: tr('Dream'), to: `/dreams?create=dream&parent=${id}&form=1` }]}
      sheet={[
        { key: 'status', label: tr('Status'), value: lifecycleStatusLabels[shown.status] },
        { key: 'priority', label: tr('Priority'), value: priorityLabels[shown.priority] },
        { key: 'visionStatement', label: tr('Vision Statement'), value: shown.visionStatement },
        { key: 'description', label: tr('Description'), value: shown.description },
      ]}
      onArchive={() => archiveVisionArea(token, id)} onSaved={afterSave} windowRef={window} onClose={onClose} expanded={expanded} onExpand={onExpand}
      main={(
        <>
          {!record.archived && record.status === 'ARCHIVED' && (
            <p className="record-hint">{tr('This area is not fully archived. Choose another status, or use Archive in the row menu.')}</p>
          )}
          <RecordText icon heading={tr('Description')} value={shown.description} maxLength={2000} readOnly={locked} onChange={(description) => change({ description })} />
          <RecordText heading={tr('Vision Statement')} value={shown.visionStatement} maxLength={3000} readOnly={locked}
            onChange={(visionStatement) => change({ visionStatement })} />
          <section className="record-section">
            <h2>{tr('Dreams')}</h2>
            {dreams.length === 0 ? <p className="record-empty">{tr('No dreams yet.')}</p> : (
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
                  {dreams.map((dream, at) => (
                    <tr key={dream.id}>
                      <td>{at + 1}</td>
                      <td><RecordCode code={dream.code} /></td>
                      <td><PlaceLink from={record.code} to={`/dreams?open=${dream.id}`}>{dream.title}</PlaceLink></td>
                      <td><StatusBadge status={dream.status} /></td>
                      <td>{dream.targetDate ? <RelativeDate date={dream.targetDate} completed={dream.status === 'COMPLETED'} /> : '—'}</td>
                      <td><ProgressBar value={explainProgress('dream', dream, plan)?.value ?? Number(dream.progressPercent ?? 0)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
      side={(
        <RecordPanel title={tr('Details')} startsOpen={!onPhone()}><RecordRows rows={details} /></RecordPanel>
      )}
    />
  );
}
