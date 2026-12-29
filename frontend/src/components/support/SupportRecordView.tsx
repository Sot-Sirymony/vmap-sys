import { stageWords } from '../../utils/growthContent';
import { useRecordsChanged } from '../in-place/recordsChanged';
import { useGo } from '../in-place/useGo';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import IconButton from '@mui/material/IconButton';
import { X } from 'lucide-react';
import { getCommunicationMessage } from '../../api/communicationApi';
import { getDream } from '../../api/dreamApi';
import { getGoal } from '../../api/goalApi';
import { getHelper } from '../../api/helperApi';
import { getObstacle } from '../../api/obstacleApi';
import { getPartner } from '../../api/partnerApi';
import { getStep } from '../../api/stepApi';
import { getStory } from '../../api/storyApi';
import { getTask } from '../../api/taskApi';
import { PlaceLink } from '../in-place/PlaceLink';
import { tr } from '../../i18n/translate';
import type { CommunicationMessage, Helper, Obstacle, Partner, Story, SupportKind } from '../../types/vision';
import { obstacleTypeLabels, partnerSupportTypeLabels, severityLabels } from '../../utils/enumLabels';
import { HELPER_KIND_LABELS, kindCanBePartner } from '../../utils/helperCategories';
import { localIsoDate } from '../vision-map/tree/treeModel';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { Loading } from '../common/Loading';
import { StatusBadge } from '../common/StatusBadge';
import { LinkPartnerControl } from './LinkPartnerControl';
import { MessageSendActions } from './MessageSendActions';
import { StoryPanel } from './StoryPanel';
import { showDay } from './storyLine';
import { PhoneLink } from '../common/PhoneLink';
import { useAnswerDialog } from './useAnswerDialog';
import { ICON_SIZE } from '../../design/sizes';
import { HelpersIcon, ObstaclesIcon, PartnersIcon, RequestsIcon } from '../common/concept-icons';
import '../record-detail/record-window.css';

/** V115 (FR-115-20): what an obstacle stands on, and the goal and dream above it. */
type StandsOn = { label: 'Task' | 'Step' | 'Goal' | 'Dream'; title: string; to: string };

type Loaded =
  | { kind: 'obstacle'; record: Obstacle; standsOn: StandsOn[] }
  | { kind: 'helper'; record: Helper }
  | { kind: 'partner'; record: Partner }
  | { kind: 'message'; record: CommunicationMessage };

/** Translated when shown, so a language change applies at once. */
export const SUPPORT_KIND_LABELS: Record<SupportKind, string> = {
  obstacle: 'Obstacle',
  // V106 (FR-106-35): the words of the menu. A helper who is a person says Person too.
  helper: 'Resource',
  partner: 'Person',
  message: 'Message',
};

const KIND_ICONS = { obstacle: ObstaclesIcon, helper: HelpersIcon, partner: PartnersIcon, message: RequestsIcon };

/** Where a record of each kind is edited when the page showing the drawer does not edit it itself. */
export function editPathFor(kind: SupportKind, id: number): string {
  switch (kind) {
    case 'obstacle':
      return `/obstacles?edit=${id}`;
    case 'helper':
      return `/helpers?edit=${id}`;
    case 'partner':
      return `/partners?edit=${id}`;
    default:
      return `/communication?edit=${id}`;
  }
}

/**
 * V48 (FR-48-04): an obstacle, helper, partner or message in the record
 * drawer (BRD 41): what it is, what can be done next, and its story.
 */
export function SupportRecordView({ token, kind, id, onClose, onOpen, onChanged, extraActions }: Readonly<{
  token: string;
  kind: SupportKind;
  id: number;
  onClose: () => void;
  onOpen: (kind: SupportKind, id: number) => void;
  /** The page edits its own kind of record; other kinds open their own page. */
  onChanged?: () => void;
  extraActions?: (kind: SupportKind, id: number) => ReactNode;
}>) {
  const go = useGo();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [story, setStory] = useState<Story | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [record, nextStory] = await Promise.all([fetchRecord(token, kind, id), getStory(token, kind, id)]);
      setLoaded(record);
      setStory(nextStory);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : tr('Unable to load this record.'));
    }
  }, [token, kind, id]);

  useEffect(() => {
    setLoaded(null);
    setStory(null);
    void load();
  }, [load]);
  // V121: a window over the drawer saved something.
  useRecordsChanged(() => void load());

  function changed() {
    void load();
    onChanged?.();
  }
  const answering = useAnswerDialog(token, changed);

  function edit() {
    // FR-121-09: the form opens over the drawer.
    go(editPathFor(kind, id));
  }

  const KindIcon = KIND_ICONS[kind];
  const title = loaded ? titleOf(loaded) : '';
  return (
    <article className="record-detail record-detail--drawer support-record" aria-labelledby="support-record-title">
      <header className="record-topbar">
        <span className="record-kind-icon"><KindIcon size={ICON_SIZE.control} aria-hidden /></span>
        <span className="support-record__kind">{tr(loaded?.kind === 'helper' && (loaded.record.kind === 'PERSON' || loaded.record.kind === 'ORGANIZATION')
          ? 'Person' : SUPPORT_KIND_LABELS[kind])}</span>
        <IconButton size="small" aria-label={tr('Close')} onClick={onClose}><X size={ICON_SIZE.control} aria-hidden /></IconButton>
      </header>
      {/* FR-70-01: one padded body under the top bar. V135 (FR-135-17): its facts stand in the side column. */}
      <div className="support-record__content">
      <div className="support-record__main">
      <h1 className="support-record__title" id="support-record-title">{title || '…'}</h1>
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}
      {!loaded && !error && <Loading />}
      {loaded && (
        <>
          <Texts loaded={loaded} />
          <div className="support-record__actions">
            <Button variant="secondary" onClick={edit}>{tr('Edit')}</Button>
            {loaded.kind === 'message' && !loaded.record.archived
              && (loaded.record.status === 'SENT' || loaded.record.status === 'FOLLOWED_UP') && (
              <Button onClick={() => answering.answer({
                target: { messageId: loaded.record.id },
                who: story?.partners.find((partner) => partner.id === loaded.record.partnerId)?.name ?? loaded.record.audience ?? '',
                about: loaded.record.subject, partnerId: loaded.record.partnerId, obstacleId: loaded.record.relatedObstacleId,
              })}>
                {tr('They answered')}
              </Button>
            )}
            {loaded.kind === 'message' && (
              <MessageSendActions token={token} message={loaded.record} onChanged={changed}
                partnerEmail={story?.partners.find((partner) => partner.id === loaded.record.partnerId)?.email} />
            )}
            {loaded.kind === 'helper' && <HelperActions token={token} helper={loaded.record} story={story} onChanged={changed} />}
            {loaded.kind === 'partner' && (
              <Button variant="secondary" onClick={() => go(`/communication?create=message&partnerId=${loaded.record.id}`)}>
                {tr('Write a message')}
              </Button>
            )}
            {extraActions?.(kind, id)}
          </div>
          {story && <StoryPanel story={story} today={localIsoDate()} onOpen={onOpen} />}
        </>
      )}
      </div>
      {loaded && (
        <aside className="support-record__side" aria-label={tr('Details')}>
          <section className="record-form-card">
            <h2>{tr('Details')}</h2>
            <Facts loaded={loaded} />
          </section>
        </aside>
      )}
      </div>
      {answering.dialog}
    </article>
  );
}

/** FR-48-08: a helper offers Write a message when it stands for a partner, else Link to a partner when it can. */
function HelperActions({ token, helper, story, onChanged }: Readonly<{ token: string; helper: Helper; story: Story | null; onChanged: () => void }>) {
  const go = useGo();
  if (helper.partnerId) {
    const onOne = story?.helpers.filter((row) => row.helperId === helper.id && row.obstacleId) ?? [];
    const obstacle = onOne.length === 1 ? `&obstacleId=${onOne[0].obstacleId}` : '';
    return (
      <Button variant="secondary" onClick={() => go(`/communication?create=message&partnerId=${helper.partnerId}&helperId=${helper.id}${obstacle}`)}>
        {tr('Write a message')}
      </Button>
    );
  }
  return kindCanBePartner(helper.kind) ? <LinkPartnerControl token={token} helper={helper} onLinked={onChanged} /> : null;
}

/** V135: what is written about the record, at its full width. */
function textsOf(loaded: Loaded): [string, string | null | undefined][] {
  switch (loaded.kind) {
    case 'obstacle':
      return [[tr('Description'), loaded.record.description], [tr('Solution'), loaded.record.solution]];
    case 'helper':
      return [[tr('Description'), loaded.record.details]];
    case 'message':
      return [[tr('Message'), loaded.record.messageBody]];
    default:
      return [[tr('Notes'), loaded.record.notes]];
  }
}

function Texts({ loaded }: Readonly<{ loaded: Loaded }>) {
  return textsOf(loaded).filter(([, text]) => text).map(([label, text]) => (
    <section key={label}>
      <h2 className="support-record__heading">{label}</h2>
      <p className="support-record__text">{text}</p>
    </section>
  ));
}

function Facts({ loaded }: Readonly<{ loaded: Loaded }>) {
  const rows: [string, ReactNode][] = [];
  switch (loaded.kind) {
    case 'obstacle': {
      const obstacle = loaded.record;
      rows.push([tr('Status'), <StatusBadge key="s" status={obstacle.status} />], [tr('Kind'), obstacleTypeLabels[obstacle.obstacleType]],
        [tr('Severity'), severityLabels[obstacle.severity]]);
      loaded.standsOn.forEach(({ label, title, to }) => {
        rows.push([tr(label), <PlaceLink key={label} from={obstacle.title} to={to}>{title}</PlaceLink>]);
      });
      break;
    }
    case 'helper': {
      const helper = loaded.record;
      rows.push([tr('Kind'), HELPER_KIND_LABELS[helper.kind]], [tr('Helps with'), obstacleTypeLabels[helper.category]]);
      if (helper.partnerId) {
        // R-03: these come from the partner, so editing them edits the partner.
        rows.push([tr('From person'), helper.partnerName ?? '']);
        if (helper.partnerEmail) rows.push([tr('Email'), helper.partnerEmail]);
        if (helper.partnerStatus) rows.push([tr('Stage'), stageWords(helper.partnerStatus)]);
      }
      break;
    }
    case 'partner': {
      const partner = loaded.record;
      rows.push([tr('Stage'), stageWords(partner.status)], [tr('Support type'), partnerSupportTypeLabels[partner.supportType]]);
      if (partner.role || partner.organization) rows.push([tr('Role'), [partner.role, partner.organization].filter(Boolean).join(' · ')]);
      if (partner.email) rows.push([tr('Email'), partner.email]);
      if (partner.phone) rows.push([tr('Phone'), <PhoneLink key="t" phone={partner.phone} />]);
      break;
    }
    default: {
      const message = loaded.record;
      rows.push([tr('Status'), <StatusBadge key="s" status={message.status} />]);
      if (message.sentOn) rows.push([tr('Sent'), showDay(message.sentOn)]);
      if (message.followUpDate) rows.push([tr('Follow up'), showDay(message.followUpDate)]);
      if (message.noFollowUp) rows.push([tr('Follow up'), tr('No follow-up')]);
    }
  }
  return (
    <dl className="support-record__facts">
      {rows.map(([label, value]) => (
        <div key={label} className="support-record__fact"><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

function titleOf(loaded: Loaded): string {
  switch (loaded.kind) {
    case 'obstacle':
      return loaded.record.title;
    case 'message':
      return loaded.record.subject || tr('(No subject)');
    default:
      return loaded.record.name;
  }
}

async function placeOf(label: StandsOn['label'], to: string, read: () => Promise<{ title: string }>): Promise<StandsOn> {
  return { label, to, title: (await read()).title };
}

/** Each is read by itself; one that cannot be read is left out, and the obstacle still shows. */
async function readStandsOn(token: string, { relatedTaskId: task, relatedStepId: step, relatedGoalId: goal, relatedDreamId: dream }: Obstacle) {
  const found = await Promise.allSettled([
    ...(task ? [placeOf('Task', `/tasks/${task}`, () => getTask(token, task))] : []),
    ...(step ? [placeOf('Step', `/steps/${step}`, () => getStep(token, step))] : []),
    ...(goal ? [placeOf('Goal', `/goals/${goal}`, () => getGoal(token, goal))] : []),
    ...(dream ? [placeOf('Dream', `/dreams/${dream}?edit=dream`, () => getDream(token, dream))] : []),
  ]);
  return found.flatMap((answer) => (answer.status === 'fulfilled' ? [answer.value] : []));
}

async function fetchRecord(token: string, kind: SupportKind, id: number): Promise<Loaded> {
  switch (kind) {
    case 'obstacle': {
      const record = await getObstacle(token, id);
      return { kind, record, standsOn: await readStandsOn(token, record) };
    }
    case 'helper':
      return { kind, record: await getHelper(token, id) };
    case 'partner':
      return { kind, record: await getPartner(token, id) };
    default:
      return { kind: 'message', record: await getCommunicationMessage(token, id) };
  }
}
