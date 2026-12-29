import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PageNotices } from '../components/common/PageNotices';
import { Archive, Pencil, RotateCcw, X } from 'lucide-react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { getChainAssessments } from '../api/chainAssessmentApi';
import { listDreams } from '../api/dreamApi';
import { listGoals } from '../api/goalApi';
import { listGoalGaps } from '../api/growthApi';
import {
  archiveSelfAssessmentItem,
  createSelfAssessmentItem,
  getStrengthsProfile,
  listGapHelperMatches,
  listSelfAssessmentItems,
  moveToInnerBlocker,
  removeGapCover,
  restoreSelfAssessmentItem,
  saveStrengthsProfile,
  setGapCover,
  setTopGap,
  updateSelfAssessmentItem,
} from '../api/strengthsApi';
import { getWorkStyleProfile } from '../api/workStyleProfileApi';
import { WhenToUse } from '../components/growth/WhenToUse';
import { Button } from '../components/common/Button';
import { Disclosure } from '../components/common/Disclosure';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { FormError } from '../components/common/FormError';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { Modal } from '../components/common/Modal';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { PageProblemsPanel } from '../components/diagnostics/PageProblemsPanel';
import { GapsByGoalPanel } from '../components/growth/GapsByGoalPanel';
import { InnerBlockerForm } from '../components/inner-blockers/InnerBlockerForm';
import { GapsRuleLine } from '../components/inner-blockers/GapsRuleLine';
import { MY_INNER_BLOCKERS_PATH } from '../components/inner-blockers/MyInnerBlockersCard';
import { GapCoverDialog } from '../components/strengths/GapCoverDialog';
import { EMPTY_STRENGTH_FORM, StrengthFormValues, StrengthItemForm } from '../components/strengths/StrengthItemForm';
import { useAuth } from '../context/AuthContext';
import { ICON_SIZE } from '../design/sizes';
import { useClientErrorLog } from '../hooks/useClientErrorLog';
import { useDialogAction } from '../hooks/useDialogAction';
import { useArchiveUndo } from '../hooks/useArchiveUndo';
import { useI18n } from '../i18n/I18nContext';
import { tr } from '../i18n/translate';
import type {
  ChainAssessment,
  Dream,
  GapCoverMethod,
  GapCoverRequest,
  GapHelperMatch,
  Goal,
  SelfAssessmentItem,
  SelfAssessmentItemRequest,
  StrengthKind,
  StrengthsProfile,
  StrengthsProfileChange,
  WorkStyleProfile,
} from '../types/vision';
import { gapCoverMethodLabels, relevanceLabels, strengthKindLabels } from '../utils/enumLabels';
import { StrengthSuggestion, chainForGapText, checkSuggestsInnerBlocker, strengthSuggestions } from '../utils/strengthSuggestions';
import { CompareDialog } from '../components/strengths/CompareDialog';
import { GapActionDialog } from '../components/strengths/GapActionDialog';
import { MAX_TOP_GAPS, TopGaps } from '../components/strengths/TopGaps';
import { PageSection } from './PageSection';
import { guidePath } from '../utils/planChain';

/** What a cover created, named so the remove question is clear. */
const LINKED_RECORD: Partial<Record<GapCoverMethod, string>> = {
  PARTNER: tr('the partner it added'),
  LEARN: tr('the learning step it added'),
  DELEGATE: tr('the hand-off row it added'),
  RESOURCE: tr('the resource row it added'),
};

/** The top dream first: lettered dreams by letter, then the rest in their usual order. */
function byRank(dreams: Dream[]) {
  return [...dreams].sort((a, b) => {
    if (a.letterRank && b.letterRank) return a.letterRank.localeCompare(b.letterRank);
    if (a.letterRank) return -1;
    if (b.letterRank) return 1;
    return 0;
  });
}

/** The API paths this page calls, so only its own failures are logged under it. */
const PAGE_API_PATHS = ['/strengths-profiles', '/self-assessment-items', '/dreams', '/goals', '/work-style-profile', '/chain-assessments', '/growth/goal-gaps'] as const;

/** V107 (FR-107-02): a partner and a step are archived with the item; a row of a form is removed. */
const ARCHIVES_LINKED: GapCoverMethod[] = ['PARTNER', 'LEARN'];

type PendingRemoval = { item: SelfAssessmentItem; action: 'archive' | 'uncover' };

/** V36 (D-36-4): text cut to a field's limit at a word boundary. */
export function cutAtWord(text: string, max: number): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (clean.length <= max) {
    return clean;
  }
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return (space > max / 3 ? cut.slice(0, space) : cut).replace(/[\s,.;:]+$/, '');
}

/** V36 (D-36-3): only a not archived weakness from the six-chain check can move. */
function canMove(item: SelfAssessmentItem) {
  return item.kind === 'WEAKNESS' && item.source === 'SIX_CHAIN' && !item.archived;
}

function hasExample(item: SelfAssessmentItem) {
  return Boolean(item.evidence?.trim());
}

/**
 * V79 (FR-79-10): what is left, in words, or Complete. Strengths and gaps count every active item; the
 * plan and example counts are the ones that keep the profile open.
 */
export function profileSummary(profile: StrengthsProfile, t: (text: string, values?: Record<string, string | number>) => string): string {
  if (profile.complete) {
    return t('Complete. Every gap that matters a lot has a plan, and every important item has an example.');
  }
  const all = [...profile.whatIBring, ...profile.whatILack, ...profile.recordedOnly];
  const strengths = all.filter((item) => item.kind === 'STRENGTH').length;
  const gaps = all.length - strengths;
  const parts = [
    t(strengths === 1 ? '1 strength' : '{count} strengths', { count: strengths }),
    t(gaps === 1 ? '1 gap' : '{count} gaps', { count: gaps }),
  ];
  if (profile.uncoveredGaps > 0) {
    parts.push(t(profile.uncoveredGaps === 1 ? '1 gap needs a plan' : '{count} gaps need a plan', { count: profile.uncoveredGaps }));
  }
  if (profile.missingExamples > 0) {
    parts.push(t(profile.missingExamples === 1 ? '1 needs an example' : '{count} need an example', { count: profile.missingExamples }));
  }
  return parts.join(' · ');
}

const sectionSx = { pt: 2, borderTop: '1px solid var(--border-soft)', display: 'grid', gap: 1.5 } as const;

/**
 * V8.1 FR-79 to FR-84, simplified by V79 (FR-79-05 to FR-79-20): what you bring and what you lack for one dream.
 * One line adds an item; the example, relevance and someone else's view are set later in Edit. Strengths come
 * first and there is no score (NFR-11). Each gap that matters a lot gets one plan; the rest are recorded only.
 * The goal-by-goal gaps sit below, folded (D-79-3).
 */
export function StrengthsPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [dreams, setDreams] = useState<Dream[] | null>(null);
  const [profile, setProfile] = useState<StrengthsProfile | null>(null);
  const [archived, setArchived] = useState<SelfAssessmentItem[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalGapCount, setGoalGapCount] = useState(0);
  const [workStyle, setWorkStyle] = useState<WorkStyleProfile | null>(null);
  const [latestAssessment, setLatestAssessment] = useState<ChainAssessment | undefined>(undefined);
  // V36 (D-36-4, D-36-6): the weakness being moved to inner blockers, and the notice after a move.
  const [moving, setMoving] = useState<SelfAssessmentItem | null>(null);
  const [moved, setMoved] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  // FR-79-05: the quick-add row.
  const [quickKind, setQuickKind] = useState<StrengthKind>('STRENGTH');
  const [quickText, setQuickText] = useState('');
  const quickInput = useRef<HTMLInputElement>(null);
  // V134 (FR-134-16, FR-134-22, FR-134-23): the comparison window, the next action, and who fits the gap being covered.
  const [comparing, setComparing] = useState(searchParams.get('compare') === '1');
  const [acting, setActing] = useState<SelfAssessmentItem | null>(null);
  const [matches, setMatches] = useState<GapHelperMatch[]>([]);
  // FR-79-07: the item open in the edit dialog.
  const [editing, setEditing] = useState<SelfAssessmentItem | null>(null);
  // Kept while the dialog is open: a new object would put the form back to the saved text.
  const editInitial = useMemo(() => (editing ? editValues(editing) : null), [editing]);
  // V94: Edit this item, and Remove this item?; only one is open at a time.
  const dialog = useDialogAction();
  const [covering, setCovering] = useState<SelfAssessmentItem | null>(null);
  const [coverError, setCoverError] = useState('');
  const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [recordedOpen, setRecordedOpen] = useState(false);
  // D-79-3: an old link to the By goal view opens that section.
  const [goalGapsOpen, setGoalGapsOpen] = useState(searchParams.get('view') === 'goals');
  const { failures } = useClientErrorLog(token, 'strengths', PAGE_API_PATHS);

  const ranked = useMemo(() => (dreams ? byRank(dreams) : null), [dreams]);
  const requestedId = Number(searchParams.get('dreamId'));
  const dreamId = ranked?.some((dream) => dream.id === requestedId) ? requestedId : ranked?.[0]?.id;

  useEffect(() => {
    if (!token) {
      return;
    }
    listDreams(token)
      .then(setDreams)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : t('Unable to load your dreams.')));
    // Suggestions are a help, not a requirement: if either fails, there are simply fewer.
    getWorkStyleProfile(token).then(setWorkStyle).catch(() => setWorkStyle(null));
    getChainAssessments(token)
      .then((summary) => setLatestAssessment(summary.assessments[summary.assessments.length - 1]))
      .catch(() => setLatestAssessment(undefined));
  }, [token]);

  const load = useCallback(async () => {
    if (!token || !dreamId) {
      return;
    }
    setError('');
    try {
      const [nextProfile, nextGoals, nextItems] = await Promise.all([
        getStrengthsProfile(token, dreamId),
        listGoals(token),
        showArchived ? listSelfAssessmentItems(token, dreamId, true) : Promise.resolve([] as SelfAssessmentItem[]),
      ]);
      const dreamGoals = nextGoals.filter((goal) => goal.dreamId === dreamId && !goal.archived);
      setProfile(nextProfile);
      setGoals(dreamGoals);
      setArchived(nextItems.filter((item) => item.archived));
      // FR-79-11: the folded section shows how many goal gaps it holds; a failure only hides the number.
      const goalIds = new Set(dreamGoals.map((goal) => goal.id));
      listGoalGaps(token)
        .then((gaps) => setGoalGapCount(gaps.filter((gap) => goalIds.has(gap.goalId) && !gap.closedAt).length))
        .catch(() => setGoalGapCount(0));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('Unable to load your strengths and gaps.'));
    }
  }, [token, dreamId, showArchived]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeItems = profile ? [...profile.whatIBring, ...profile.whatILack, ...profile.recordedOnly] : [];
  const suggestions = profile
    ? strengthSuggestions(workStyle, [...activeItems, ...archived].map((item) => item.description))
    : [];

  const { rowError, archive: archiveItem, restore: restoreItem, announce } = useArchiveUndo({
    archive: useCallback((id: number) => archiveSelfAssessmentItem(token ?? '', id, false), [token]),
    restore: useCallback((id: number) => restoreSelfAssessmentItem(token ?? '', id), [token]),
    reload: load,
  });

  async function run(action: () => Promise<unknown>, failure: string) {
    setActionError('');
    setNotice('');
    try {
      await action();
      await load();
      return true;
    } catch (actionFailure) {
      setActionError(actionFailure instanceof Error ? actionFailure.message : failure);
      return false;
    }
  }

  /** FR-79-05, FR-79-06: one line adds an item that matters a lot; the box clears and keeps focus. */
  async function handleQuickAdd(event: FormEvent) {
    event.preventDefault();
    const description = quickText.trim();
    if (!token || !dreamId || !description) {
      return;
    }
    setSaving(true);
    const added = await run(() => createSelfAssessmentItem(token, { dreamId, kind: quickKind, description }), t('Unable to save this item.'));
    setSaving(false);
    if (added) {
      setQuickText('');
      quickInput.current?.focus();
    }
  }

  /** FR-79-09: a Work Style suggestion is added in one click. */
  async function addSuggestion(suggestion: StrengthSuggestion) {
    if (!token || !dreamId) {
      return;
    }
    const added = await run(
      () => createSelfAssessmentItem(token, { dreamId, kind: suggestion.kind, description: suggestion.description, source: suggestion.source }),
      t('Unable to save this item.'),
    );
    if (added) {
      setNotice(t('Added. Add an example when you can.'));
    }
  }

  async function handleEdit(request: SelfAssessmentItemRequest) {
    if (!token || !editing) {
      return;
    }
    if (await dialog.run(() => updateSelfAssessmentItem(token, editing.id, request), t('Unable to save this item.'))) {
      setEditing(null);
      setNotice('');
      await load();
    }
  }

  async function handleCover(request: GapCoverRequest) {
    if (!token || !covering) {
      return;
    }
    setSaving(true);
    setCoverError('');
    try {
      await setGapCover(token, covering.id, request);
      setCovering(null);
      await load();
    } catch (coverFailure) {
      setCoverError(coverFailure instanceof Error ? coverFailure.message : t('Unable to save how this gap is covered.'));
    } finally {
      setSaving(false);
    }
  }

  /** FR-134-23: the way to cover it opens at once; the own helpers that fit appear when they are known. */
  function openCover(item: SelfAssessmentItem) {
    setCoverError('');
    setMatches([]);
    setCovering(item);
    if (token) listGapHelperMatches(token, item.id).then(setMatches).catch(() => setMatches([]));
  }

  /** FR-134-21: the person's own choice. */
  const markTop = (item: SelfAssessmentItem, topGap: boolean) =>
    run(() => setTopGap(token ?? '', item.id, topGap), t('Your top 3 could not be changed.'));

  const archivesLinked = Boolean(pendingRemoval?.item.coverMethod && ARCHIVES_LINKED.includes(pendingRemoval.item.coverMethod));

  function closeDialog() {
    dialog.close();
    setEditing(null);
    setPendingRemoval(null);
  }

  /** Asks about the linked record only when there is one (AC-10). */
  function requestRemoval(item: SelfAssessmentItem, action: PendingRemoval['action']) {
    if (item.coverMethod && !item.coverExisting && LINKED_RECORD[item.coverMethod]) {
      setPendingRemoval({ item, action });
    } else {
      void finishRemoval({ item, action }, false);
    }
  }

  async function finishRemoval(removal: PendingRemoval, removeLinked: boolean) {
    if (!token) {
      return;
    }
    let note: string | null | undefined;
    const send = async () => {
      const result = removal.action === 'archive'
        ? await archiveSelfAssessmentItem(token, removal.item.id, removeLinked)
        : await removeGapCover(token, removal.item.id, removeLinked);
      note = result.note;
    };
    if (pendingRemoval) {
      // V94: asked in a dialog, which shows a refusal and closes only once it is done.
      if (!(await dialog.run(send, removal.action === 'archive' ? t('This entry could not be archived.') : t('Unable to remove this.')))) {
        return;
      }
      setPendingRemoval(null);
      setNotice('');
      if (removal.action === 'archive') announce(removal.item.id);
      await load();
    } else if (removal.action === 'archive') {
      await archiveItem(removal.item.id);
    } else {
      await run(send, t('Unable to remove this.'));
    }
    if (note) {
      setNotice(t(note));
    }
  }

  async function handleSaveSnapshot() {
    if (!token || !dreamId) {
      return;
    }
    setSaving(true);
    await run(() => saveStrengthsProfile(token, dreamId), t('Unable to save your profile.'));
    setSaving(false);
  }

  function editValues(item: SelfAssessmentItem): StrengthFormValues {
    return {
      kind: item.kind,
      description: item.description,
      evidence: item.evidence ?? '',
      relevance: item.relevance,
      source: item.source,
      outsideBy: item.outsideBy ?? '',
      outsideView: item.outsideView ?? '',
      outsideAgrees: item.outsideAgrees ?? null,
    };
  }

  function itemRow(item: SelfAssessmentItem, showCover: boolean) {
    const example = hasExample(item);
    return (
      <Box key={item.id} className="strength-row" sx={{ display: 'grid', gap: 1 }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{item.description}</Typography>
            {example ? (
              <Typography variant="body2" color="text.secondary">{t('Example: {text}', { text: item.evidence ?? '' })}</Typography>
            ) : (
              // FR-79-08: said in words, with the way to fix it.
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="body2" color="text.secondary">{t('No example yet')}</Typography>
                <Button variant="text" aria-label={t('Add an example for {name}', { name: item.description })} onClick={() => setEditing(item)}>
                  {t('Add an example')}
                </Button>
              </Box>
            )}
            {item.outsideView && (
              <Typography variant="body2" color="text.secondary">
                {item.outsideBy
                  ? t('{name} said: {text}', { name: item.outsideBy, text: item.outsideView })
                  : t('Someone said: {text}', { text: item.outsideView })}
              </Typography>
            )}
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5, alignItems: 'center' }}>
              {!showCover && item.relevance !== 'HIGH' && <Chip size="small" label={t(strengthKindLabels[item.kind])} />}
              {!showCover && item.relevance !== 'HIGH' && <Chip size="small" variant="outlined" label={t(relevanceLabels[item.relevance])} />}
              {item.outsideMismatch && <Chip size="small" color="warning" label={t('Outside view differs')} />}
              {showCover && item.coverMethod && (
                <Chip
                  size="small"
                  color="success"
                  label={item.coverNote
                    ? t('Covered: {method}: {note}', { method: t(gapCoverMethodLabels[item.coverMethod]), note: item.coverNote })
                    : t('Covered: {method}', { method: t(gapCoverMethodLabels[item.coverMethod]) })}
                  onDelete={() => requestRemoval(item, 'uncover')}
                  deleteIcon={<X size={ICON_SIZE.inline} aria-label={t('Change how {name} is covered', { name: item.description })} />}
                />
              )}
              {showCover && !item.coverMethod && <Typography variant="body2" sx={{ fontWeight: 600 }}>{t('Needs a plan')}</Typography>}
            </Box>
            {(showCover && (!item.coverMethod || !item.topGap)) || canMove(item) ? (
              <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                {showCover && !item.coverMethod && (
                  <Button variant="secondary" aria-label={t('Cover {name}', { name: item.description })}
                    onClick={() => openCover(item)}>
                    {t('Cover it')}
                  </Button>
                )}
                {showCover && !item.topGap && (
                  <Button variant="text" aria-label={t('Put {name} in my top 3', { name: item.description })} disabled={topGaps.length >= MAX_TOP_GAPS}
                    onClick={() => void markTop(item, true)}>
                    {t('Put in my top 3')}
                  </Button>
                )}
                {canMove(item) && moving?.id !== item.id && (
                  // V36 (D-36-3): a mindset item from the check belongs with the inner blockers.
                  <Button variant="text" aria-label={t('Move {name} to inner blockers', { name: item.description })}
                    onClick={() => { setMoved(false); setMoving(item); }}>
                    {t('Move to inner blockers')}
                  </Button>
                )}
              </Box>
            ) : null}
          </Box>
          <IconButton size="small" aria-label={t('Edit {name}', { name: item.description })} onClick={() => setEditing(item)}>
            <Pencil size={ICON_SIZE.inline} />
          </IconButton>
          <IconButton size="small" aria-label={t('Archive {name}', { name: item.description })} onClick={() => requestRemoval(item, 'archive')}>
            <Archive size={ICON_SIZE.inline} />
          </IconButton>
        </Box>
        {rowError?.id === item.id && <Alert severity="error">{rowError.message}</Alert>}
        {moving?.id === item.id && token && (
          // V36 (D-36-4, D-36-5): the inner blocker form, filled in; the practice is the participant's to write.
          <Box component="section" aria-label={t('Move to inner blockers')}
            sx={{ p: 1.5, border: 1, borderColor: 'primary.main', borderRadius: 'var(--style-radius-control)', display: 'grid', gap: 1 }}>
            <Typography variant="subtitle2">{t('Move this to My inner blockers?')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t('Write one short practice for it. This item is archived here, not deleted, and anything its cover created is kept.')}
            </Typography>
            <InnerBlockerForm token={token} fixedDreamId={item.dreamId}
              initial={{ blocker: cutAtWord(item.description, 120), showsUp: cutAtWord(item.evidence ?? '', 500), practice: '',
                chainKey: chainForGapText(item.description) || null, dreamId: item.dreamId }}
              submitLabel={t('Move it')}
              onSubmit={(request) => moveToInnerBlocker(token, item.id, request)}
              onSaved={() => { setMoving(null); setMoved(true); void load(); }}
              onCancel={() => setMoving(null)} />
          </Box>
        )}
      </Box>
    );
  }

  function changeText(change: StrengthsProfileChange) {
    if (change.type === 'ADDED') return t('Added: {name}', { name: change.description });
    if (change.type === 'REMOVED') return t('No longer listed: {name}', { name: change.description });
    const parts: string[] = [];
    if (change.relevanceBefore !== change.relevanceAfter && change.relevanceBefore && change.relevanceAfter) {
      parts.push(t('{before} → {after}', { before: t(relevanceLabels[change.relevanceBefore]), after: t(relevanceLabels[change.relevanceAfter]) }));
    }
    if (change.coverBefore !== change.coverAfter) {
      const before = change.coverBefore ? t(gapCoverMethodLabels[change.coverBefore]) : t('Not covered');
      const after = change.coverAfter ? t(gapCoverMethodLabels[change.coverAfter]) : t('Not covered');
      parts.push(t('{before} → {after}', { before, after }));
    }
    return t('Changed: {name} ({detail})', { name: change.description, detail: parts.join(', ') });
  }

  const topGaps = (profile?.whatILack ?? []).filter((item) => item.topGap);
  const showInnerBlockerHint = checkSuggestsInnerBlocker(latestAssessment);

  return (
    <PageSection
      title={t('Strengths & gaps')}
      subtitle={t('What you bring and what you lack for one dream')}
      actions={dreamId ? <Button variant="secondary" onClick={() => navigate(`/plan?dreamId=${dreamId}`)}>{t('Back to the plan checklist')}</Button> : undefined}
    >
      <WhenToUse page="strengths" />
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}
      {!dreams && !error && <Loading />}
      {dreams && dreams.length === 0 && (
        <EmptyState action={<Button onClick={() => navigate(guidePath())}>{t('Create your first dream')}</Button>}>
          {t('Strengths and gaps are judged against a dream.')}
        </EmptyState>
      )}
      {ranked && ranked.length > 0 && dreamId && (
        <Stack spacing={2}>
          {/* FR-79-12: the picker only when there is a choice to make. */}
          {ranked.length > 1 && (
            <label>
              {t('Dream')}
              <FormControl fullWidth size="small">
                <Select
                  SelectDisplayProps={{ 'aria-label': t('Dream') }}
                  value={String(dreamId)}
                  onChange={(event) => { setEditing(null); setSearchParams({ dreamId: event.target.value }); }}
                >
                  {ranked.map((dream) => (
                    <MenuItem value={String(dream.id)} key={dream.id}>{dream.letterRank ? `${dream.letterRank} · ${dream.title}` : dream.title}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </label>
          )}

          {!profile && <Loading />}
          {profile && profile.dreamId === dreamId && (
            <>
              {/* FR-79-10: what is left, in words. */}
              <Typography role="status" aria-label={t('Profile summary')} variant="body1" sx={{ fontWeight: 600 }}>
                {profileSummary(profile, t)}
              </Typography>

              {/* V134 (FR-134-16): what the dream asks for, beside what I have. */}
              <Box><Button variant="secondary" onClick={() => setComparing(true)}>{t('Compare with my situation')}</Button></Box>

              {/* FR-79-05: one line adds an item; Add is the page's only solid button (NFR-79-01). */}
              <Box component="form" className="strengths-quick-add" aria-label={t('Add a strength or gap')} onSubmit={(event: FormEvent) => void handleQuickAdd(event)}>
                <ToggleButtonGroup exclusive size="small" aria-label={t('Type')} value={quickKind}
                  onChange={(_event, kind: StrengthKind | null) => kind && setQuickKind(kind)}>
                  <ToggleButton value="STRENGTH">{t('Strength')}</ToggleButton>
                  <ToggleButton value="WEAKNESS">{t('Gap')}</ToggleButton>
                </ToggleButtonGroup>
                <Box sx={{ flex: '1 1 240px', minWidth: 0 }}>
                  <Input
                    inputRef={quickInput}
                    aria-label={quickKind === 'STRENGTH' ? t('What do you bring?') : t('What do you lack?')}
                    placeholder={quickKind === 'STRENGTH' ? t('What do you bring? For example: explaining ideas clearly') : t('What do you lack? For example: public speaking')}
                    value={quickText}
                    maxLength={300}
                    onChange={(event) => setQuickText(event.target.value)}
                  />
                </Box>
                <Button type="submit" disabled={saving || !quickText.trim()}>{t('Add')}</Button>
              </Box>
              <Typography variant="caption" color="text.secondary" className="strengths-quick-add__note">
                {t('Added items matter a lot. Add an example or change it with Edit.')}
              </Typography>

              {/* V78 (FR-78-06): the standing notices share one area; the error stays an alert. */}
              <PageNotices notices={[
                moved && {
                  key: 'moved',
                  text: t('Moved to My inner blockers. The old item is archived here.'),
                  action: <Button variant="text" onClick={() => navigate(MY_INNER_BLOCKERS_PATH)}>{t('View it')}</Button>,
                  onClose: () => setMoved(false),
                },
                Boolean(notice) && { key: 'notice', text: notice, onClose: () => setNotice('') },
                profile.retakeSuggested && {
                  key: 'retake',
                  text: t('Your last snapshot is 12 weeks old or more. Look at your list again and save a new snapshot.'),
                },
              ]} />
              {actionError && <Alert severity="error">{t(actionError)}</Alert>}

              {(suggestions.length > 0 || showInnerBlockerHint) && (
                <Box component="section" aria-label={t('Suggestions')} sx={{ display: 'grid', gap: 1 }}>
                  <Typography variant="subtitle2">{t('Suggestions from your Work Style')}</Typography>
                  {showInnerBlockerHint && (
                    // V36 (D-36-2): the check points to inner blockers, not to a gap.
                    <Alert severity="info" action={<Button variant="secondary" onClick={() => navigate(MY_INNER_BLOCKERS_PATH)}>{t('Add as an inner blocker')}</Button>}>
                      {t('Your check suggests something that holds you back inside. Add it as an inner blocker.')}
                    </Alert>
                  )}
                  {suggestions.map((suggestion) => (
                    <Box key={suggestion.description} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <Chip size="small" label={t(strengthKindLabels[suggestion.kind])} />
                      <Typography variant="body2" sx={{ flex: 1 }}>{suggestion.description}</Typography>
                      <Button variant="secondary" aria-label={t('Add {name}', { name: suggestion.description })} onClick={() => void addSuggestion(suggestion)}>
                        {t('Add')}
                      </Button>
                    </Box>
                  ))}
                </Box>
              )}

              <Box component="section" aria-label={t('What I bring')} sx={sectionSx}>
                <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>{t('What I bring')}</Typography>
                {profile.whatIBring.length === 0
                  ? <Typography variant="body2" color="text.secondary">{t('No strengths that matter a lot yet. Add one above.')}</Typography>
                  : profile.whatIBring.map((item) => itemRow(item, false))}
              </Box>

              {profile.whatILack.length > 0 && (
                <TopGaps items={topGaps} onAct={setActing} onCover={openCover} onLeave={(item) => void markTop(item, false)} />
              )}

              <Box component="section" aria-label={t('What I lack')} sx={sectionSx}>
                <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>{t('What I lack')}</Typography>
                {/* FR-79-13: the one rule that tells a gap from an inner blocker. */}
                <GapsRuleLine link={<Link component={RouterLink} to={MY_INNER_BLOCKERS_PATH}>{t('Open My inner blockers')}</Link>} />
                {profile.whatILack.length === 0
                  ? <Typography variant="body2" color="text.secondary">{t('No gaps that matter a lot yet. Switch to Gap above to add one.')}</Typography>
                  : profile.whatILack.map((item) => itemRow(item, true))}
                <Typography variant="caption" color="text.secondary">
                  {t('Learning it yourself: {count} of {limit}', { count: profile.learnInUse, limit: profile.learnLimit })}
                </Typography>
              </Box>

              {/* FR-79-11: folded, with its count. */}
              {profile.recordedOnly.length > 0 && (
                <Disclosure className="strengths-fold" label={t('Recorded only ({count})', { count: profile.recordedOnly.length })}
                  hint={t('Matter less to this dream, so they need no action.')} open={recordedOpen} onToggle={setRecordedOpen}>
                  <Stack spacing={1.5}>{profile.recordedOnly.map((item) => itemRow(item, false))}</Stack>
                </Disclosure>
              )}

              {/* D-79-3: the goal-by-goal gaps on the same page, folded. */}
              <Disclosure className="strengths-fold" label={t('Gaps by goal ({count})', { count: goalGapCount })}
                hint={t('Skill and resource gaps for each goal, and where each will come from.')}
                open={goalGapsOpen} onToggle={setGoalGapsOpen}>
                {token && <GapsByGoalPanel token={token} dreamId={dreamId} />}
              </Disclosure>

              {profile.comparedWith && (
                <Box component="section" aria-label={t('What changed')} sx={sectionSx}>
                  <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
                    {t('What changed since your snapshot of {date}', { date: profile.comparedWith })}
                  </Typography>
                  {profile.changes.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">{t('Nothing has changed.')}</Typography>
                  ) : (
                    <Stack spacing={0.5}>
                      {profile.changes.map((change, index) => (
                        <Typography variant="body2" key={`${change.type}-${change.description}-${index}`}>{changeText(change)}</Typography>
                      ))}
                    </Stack>
                  )}
                </Box>
              )}

              {/* FR-79-19, D-79-4: a snapshot, clearly not "save my work". */}
              <Box component="section" aria-label={t('Snapshot')} sx={sectionSx}>
                <Typography variant="body2" color="text.secondary">
                  {t('Your items are saved as you add them. A snapshot keeps today\'s list so you can see what changed later.')}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Button variant="secondary" onClick={() => void handleSaveSnapshot()} disabled={saving || activeItems.length === 0}>
                    {t('Save a snapshot to compare later')}
                  </Button>
                  {profile.lastSavedOn && (
                    <Typography variant="caption" color="text.secondary">{t('Last snapshot {date}', { date: profile.lastSavedOn })}</Typography>
                  )}
                  <Box sx={{ ml: 'auto' }}>
                    <ShowArchivedToggle checked={showArchived} onToggle={() => setShowArchived((current) => !current)} />
                  </Box>
                </Box>
                {showArchived && archived.length > 0 && (
                  <Stack spacing={1} role="group" aria-label={t('Archived')}>
                    <Typography variant="subtitle2">{t('Archived')}</Typography>
                    {archived.map((item) => (
                      <Box key={item.id} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography variant="body2" sx={{ flex: 1 }}>{item.description}</Typography>
                        <IconButton size="small" aria-label={t('Restore {name}', { name: item.description })}
                          onClick={() => void restoreItem(item.id)}>
                          <RotateCcw size={ICON_SIZE.inline} />
                        </IconButton>
                        {rowError?.id === item.id && <Alert severity="error" sx={{ flexBasis: '100%' }}>{rowError.message}</Alert>}
                      </Box>
                    ))}
                  </Stack>
                )}
              </Box>
            </>
          )}
        </Stack>
      )}

      {failures.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <PageProblemsPanel failures={failures} />
        </Box>
      )}

      {editing && editInitial && dreamId && (
        // FR-79-07: edit in a dialog, so the list keeps its place.
        <Modal title={t('Edit this item')} onClose={closeDialog} locked={dialog.locked}>
          <Box sx={{ pt: 1 }}>
            <StrengthItemForm
              dreamId={editing.dreamId}
              initial={editInitial}
              editing
              saving={dialog.running}
              locked={dialog.locked}
              error={<FormError failure={dialog.failure} slow={dialog.slow} />}
              onSubmit={(request) => void handleEdit(request)}
              onCancel={closeDialog}
            />
          </Box>
        </Modal>
      )}

      {comparing && profile && profile.dreamId === dreamId && token && (
        <CompareDialog token={token} profile={profile} onChanged={load} onClose={() => {
          setComparing(false);
          setSearchParams({ dreamId: String(dreamId) }, { replace: true });
        }} />
      )}
      {acting && token && (
        <GapActionDialog token={token} item={acting} goals={goals} onSaved={load} onClose={() => setActing(null)} />
      )}

      {covering && profile && (
        <GapCoverDialog
          item={covering}
          goals={goals}
          matches={matches}
          learnInUse={profile.learnInUse}
          learnLimit={profile.learnLimit}
          saving={saving}
          error={coverError}
          onSubmit={(request) => void handleCover(request)}
          onClose={() => setCovering(null)}
        />
      )}

      {pendingRemoval && pendingRemoval.item.coverMethod && (
        <Modal
          title={pendingRemoval.action === 'archive' ? t('Archive this item?') : t('Change how this gap is covered?')}
          onClose={closeDialog}
          locked={dialog.locked}
        >
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2">
              {t(archivesLinked ? 'Do you also want to archive {what}?' : 'Do you also want to remove {what}?', { what: t(LINKED_RECORD[pendingRemoval.item.coverMethod] ?? '') })}
            </Typography>
            <FormError failure={dialog.failure} slow={dialog.slow} />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button variant="danger" disabled={dialog.running} onClick={() => void finishRemoval(pendingRemoval, true)}>{t(archivesLinked ? 'Archive it too' : 'Remove it too')}</Button>
              <Button variant="secondary" disabled={dialog.running} onClick={() => void finishRemoval(pendingRemoval, false)}>{t('Keep it')}</Button>
              <Button variant="text" disabled={dialog.locked} onClick={closeDialog}>{t('Cancel')}</Button>
            </Box>
          </Stack>
        </Modal>
      )}
    </PageSection>
  );
}

// Kept so other code importing the empty form still works.
export { EMPTY_STRENGTH_FORM };
