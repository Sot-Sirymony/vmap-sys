import { formatDateTime } from '../i18n/formatDate';
import { useCallback, useEffect, useState } from 'react';
import { listWaitingRequests } from '../api/followUpsDueApi';
import { LoadFailed } from '../components/common/LoadFailed';
import { PhoneLink } from '../components/common/PhoneLink';
import { PlaceLink } from '../components/in-place/PlaceLink';
import { showDay } from '../components/support/storyLine';
import { useAnswerDialog } from '../components/support/useAnswerDialog';
import { ContactLogCard } from '../components/partners/ContactLogCard';
import { StageHistoryCard } from '../components/partners/StageHistoryCard';
import { Link, useNavigate, useParams } from 'react-router';
import { listCommunicationMessages } from '../api/communicationApi';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { getPartner } from '../api/partnerApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { listVisionAreas } from '../api/visionAreaApi';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { isMissing, MissingRecord } from '../components/common/MissingRecord';
import { Loading } from '../components/common/Loading';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import type { CommunicationMessage, Dream, FollowUpDueRow, Goal, Partner, PartnerStage, TaskItem, VisionArea, VisionStep } from '../types/vision';
import { INTEGRITY_CHECKLIST_QUESTIONS, offerTypeLabels, partnerMotivatorLabels, partnerSupportTypeLabels } from '../utils/enumLabels';
import { workStyleArchetypeLabels } from '../utils/workStyleAssessment';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { PARTNER_STAGE_LABELS, partnerStage } from '../utils/growthContent';

// FR-70-13 (D-70-2): the D-66-5 stages, the same ones the Partners list and board use.
const STAGE_PATH: PartnerStage[] = ['IDENTIFIED', 'CONTACTED', 'IN_TALKS', 'AGREED'];

export function PartnerDetailPage() {
  const { token, user } = useAuth();
  const { partnerId } = useParams();
  const navigate = useNavigate();
  const [partner, setPartner] = useState<Partner | null>(null);
  const [messages, setMessages] = useState<CommunicationMessage[]>([]);
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [waiting, setWaiting] = useState<FollowUpDueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  // V106 (FR-106-31): the parts fail on their own; what did load still shows.
  const [messagesFailed, setMessagesFailed] = useState(false);
  const [workFailed, setWorkFailed] = useState(false);

  const loadMessages = useCallback(() => {
    if (!token || !partnerId) {
      return Promise.resolve();
    }
    setMessagesFailed(false);
    const read = async () => {
      setMessages((await listCommunicationMessages(token, 0, 100, false, 'id,desc', '', { partnerId, status: '' })).content);
    };
    // Which message still waits for an answer only decides where "They answered" shows.
    const readWaiting = async () => setWaiting((await listWaitingRequests(token)) ?? []);
    readWaiting().catch(() => setWaiting([]));
    return read().catch(() => setMessagesFailed(true));
  }, [token, partnerId]);

  const loadWork = useCallback(() => {
    if (!token) {
      return Promise.resolve();
    }
    setWorkFailed(false);
    return Promise.all([listVisionAreas(token), listDreams(token), listGoals(token), listSteps(token), listTasks(token)])
      .then(([areaData, dreamData, goalData, stepData, taskData]) => {
        setVisionAreas(areaData);
        setDreams(dreamData);
        setGoals(goalData);
        setSteps(stepData);
        setTasks(taskData);
      })
      .catch(() => setWorkFailed(true));
  }, [token]);

  useEffect(() => {
    if (!token || !partnerId) {
      return;
    }
    setLoading(true);
    const loadPartner = getPartner(token, Number(partnerId))
      .then((partnerData) => {
        setPartner(partnerData);
        setError('');
      })
      .catch((loadError) => {
        setMissing(isMissing(loadError));
        setError(loadError instanceof Error ? loadError.message : tr('Unable to load partner.'));
      });
    void Promise.all([loadPartner, loadMessages(), loadWork()]).finally(() => setLoading(false));
  }, [token, partnerId, loadMessages, loadWork]);

  const answering = useAnswerDialog(token, () => void loadMessages());

  if (loading) {
    return <PageSection title={tr('Partner')} subtitle={tr('Loading partner details.')}><Loading /></PageSection>;
  }
  if (missing) {
    return <PageSection title={tr('Partner')} subtitle={tr('Partner details.')}><MissingRecord kind="partner" /></PageSection>;
  }
  if (error || !partner) {
    return (
      <PageSection title={tr('Partner')} subtitle={tr('Partner details.')}>
        <ErrorMessage message={error || tr('Partner not found.')} />
        <Button type="button" onClick={() => navigate('/partners')}>{tr('Back to partners')}</Button>
      </PageSection>
    );
  }

  const stage = partnerStage(partner.status);
  // A declined partner ends the path at Declined instead of Agreed.
  const stagePath: PartnerStage[] = stage === 'DECLINED' ? ['IDENTIFIED', 'CONTACTED', 'IN_TALKS', 'DECLINED'] : STAGE_PATH;
  const area = visionAreas.find((item) => item.id === partner.relatedVisionAreaId);
  const dream = dreams.find((item) => item.id === partner.relatedDreamId);
  const goal = goals.find((item) => item.id === partner.relatedGoalId);
  const step = steps.find((item) => item.id === partner.relatedStepId);
  const task = tasks.find((item) => item.id === partner.relatedTaskId);
  const linkedItems = [
    area && { label: tr('Vision Area'), name: area.name, to: `/dreams?visionAreaId=${area.id}` },
    dream && { label: tr('Dream'), name: dream.title, to: `/dreams/${dream.id}` },
    goal && { label: tr('Goal'), name: goal.title, to: `/steps?goalId=${goal.id}` },
    step && { label: tr('Step'), name: step.title, to: `/tasks?stepId=${step.id}` },
    task && { label: tr('Task'), name: task.title, to: `/tasks?stepId=${task.stepId}` },
  ].filter((item): item is { label: string; name: string; to: string } => Boolean(item));

  // FR-70-13: only the details that are filled in; Add details opens the form for the rest.
  const allProfileRows: { label: string; value: string | null | undefined; phone?: boolean }[] = [
    { label: tr('Support Type'), value: partnerSupportTypeLabels[partner.supportType] },
    { label: tr('Role'), value: partner.role },
    { label: tr('Organization'), value: partner.organization },
    { label: tr('Email'), value: partner.email },
    { label: tr('Phone'), value: partner.phone, phone: true },
    { label: tr('Strength'), value: partner.strength },
    { label: tr('Offer Type'), value: partner.offerType ? offerTypeLabels[partner.offerType] : null },
    { label: tr('Primary Motivator'), value: partner.primaryMotivator ? partnerMotivatorLabels[partner.primaryMotivator] : null },
    { label: tr('Work Style'), value: partner.workStyleType ? workStyleArchetypeLabels[partner.workStyleType] : null },
    { label: tr('Notes'), value: partner.notes },
  ];
  const profileRows = allProfileRows.filter((row): row is { label: string; value: string; phone?: boolean } => Boolean(row.value?.trim()));
  const editPath = `/partners?edit=${partner.id}`;

  // FR-50.3: an audit trail, not just a one-time gate — visible here after
  // the fact whether or not this partner was ever flagged.
  const flaggedConcerns = INTEGRITY_CHECKLIST_QUESTIONS.filter((question) => partner[question.key]).map((question) => question.label);
  const vettingRows: { label: string; value: string }[] = [
    { label: tr('Vetted'), value: partner.vettedAt ? formatDateTime(new Date(partner.vettedAt)) : tr('Not yet vetted') },
    { label: tr('Concerns flagged'), value: flaggedConcerns.length > 0 ? flaggedConcerns.join('; ') : tr('None') },
    ...(partner.riskOverrideNote ? [{ label: tr('Why proceeded anyway'), value: partner.riskOverrideNote }] : []),
  ];

  return (
    <PageSection title={`${partner.name} (${partner.code})`} subtitle={tr('Recruitment profile, linked work, and message history.')}>
      <div className="toolbar">
        <Link to="/partners">{tr('← Back to partners')}</Link>
        {/* FR-70-13: the main actions at the top; the stage shows once, in the stepper below. */}
        <Stack direction="row" spacing={1} sx={{ ml: 'auto', flexWrap: 'wrap' }}>
          <Button type="button" onClick={() => navigate(`/communication?create=message&partnerId=${partner.id}`)}>{tr('Write a message')}</Button>
          <Button type="button" variant="secondary" onClick={() => navigate(editPath)}>{tr('Edit')}</Button>
        </Stack>
      </div>
      {(partner.brings || partner.iOffer) && (
        <p>
          {partner.brings && <>{tr('They bring')}: {partner.brings}<br /></>}
          {partner.iOffer && <>{tr('I offer')}: {partner.iOffer}</>}
        </p>
      )}
      <Card>
        <CardHeader title={tr('Stage')} subheader={tr('To change it, edit the status.')} />
        <CardContent>
          <ol className="stage-path" aria-label={tr('Stage')}>
            {stagePath.map((candidate) => (
              <li key={candidate} className={candidate === stage ? 'stage-path__step stage-path__step--current' : 'stage-path__step'}
                aria-current={candidate === stage ? 'step' : undefined}>
                {tr(PARTNER_STAGE_LABELS[candidate])}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
      <div className="two-column">
        <Card>
          <CardHeader title={tr('Profile')}
            action={profileRows.length < 4 ? <Button type="button" variant="secondary" onClick={() => navigate(editPath)}>{tr('Add details')}</Button> : undefined} />
          <CardContent>
            <div className="status-grid">
              {profileRows.map((row) => (
                <div className="status-row" key={row.label}>
                  <Typography variant="body2" color="text.secondary">{row.label}</Typography>
                  <Typography variant="body2" sx={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{row.phone ? <PhoneLink phone={row.value} /> : row.value}</Typography>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title={tr('Linked work')} subheader={tr('Where this partner is expected to help')} />
          <CardContent>
            {workFailed ? (
              <LoadFailed text={tr('Could not load the linked work.')} onRetry={() => void loadWork()} />
            ) : linkedItems.length === 0 ? (
              <EmptyState>{tr('Not linked to any work item yet.')}</EmptyState>
            ) : (
              <div className="status-grid">
                {linkedItems.map((item) => (
                  <div className="status-row" key={item.label}>
                    <Typography variant="body2" color="text.secondary">{item.label}</Typography>
                    <Link to={item.to}>{item.name}</Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      {(partner.supportType === 'FINANCIAL' || partner.supportType === 'TECHNICAL') && (
        <Card>
          <CardHeader title={tr('Integrity vetting')} subheader={tr('Checked once before this partner\'s first move to Active')} />
          <CardContent>
            <div className="status-grid">
              {vettingRows.map((row) => (
                <div className="status-row" key={row.label}>
                  <Typography variant="body2" color="text.secondary">{row.label}</Typography>
                  <Typography variant="body2" sx={{ textAlign: 'right', overflowWrap: 'anywhere' }}>{row.value}</Typography>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      {token && <StageHistoryCard token={token} partnerId={partner.id} status={partner.status} />}
      {token && (
        <ContactLogCard
          token={token}
          partner={partner}
          goals={goals}
          steps={steps}
          defaultStepId={partner.relatedStepId ?? tasks.find((task) => task.id === partner.relatedTaskId)?.stepId ?? null}
          owner={user?.fullName ?? ''}
          onChanged={() => void getPartner(token, partner.id).then(setPartner)}
        />
      )}
      <Card>
        <CardHeader title={tr('Communication history')} subheader={tr('Every message prepared for this partner')} />
        <CardContent>
          {messagesFailed ? (
            <LoadFailed text={tr('Could not load the messages.')} onRetry={() => void loadMessages()} />
          ) : messages.length === 0 ? (
            <EmptyState>
              {tr('No messages yet.')} <Link to={`/communication?create=message&partnerId=${partner.id}`}>{tr('Write a message')}</Link>
            </EmptyState>
          ) : (
            <TableContainer tabIndex={0} role="region" aria-label={tr('Messages to this partner')}>
              <Table className="data-table">
                <TableHead>
                  <TableRow>
                    <TableCell>{tr('Subject')}</TableCell>
                    <TableCell>{tr('Audience')}</TableCell>
                    <TableCell>{tr('Status')}</TableCell>
                    <TableCell>{tr('Follow Up')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {messages.map((message) => (
                    <TableRow key={message.id}>
                      <TableCell sx={{ fontWeight: 500 }}>
                        <PlaceLink from={partner.name} to={`/communication?open=${message.id}&openKind=message`}>
                          {message.subject || tr('(No subject)')}
                        </PlaceLink>
                      </TableCell>
                      <TableCell>{message.audience || '-'}</TableCell>
                      <TableCell><StatusBadge status={message.status} /></TableCell>
                      <TableCell>
                        {message.followUpDate ? showDay(message.followUpDate) : '-'}
                        {waiting.some((row) => row.messageId === message.id) && (
                          <Button type="button" variant="text" onClick={() => answering.answer({
                            target: { messageId: message.id }, who: partner.name, about: message.subject,
                            partnerId: partner.id, obstacleId: message.relatedObstacleId,
                          })}>{tr('They answered')}</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
      {answering.dialog}
    </PageSection>
  );
}
