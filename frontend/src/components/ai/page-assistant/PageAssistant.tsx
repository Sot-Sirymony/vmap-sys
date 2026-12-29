import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { X } from 'lucide-react';
import { CoachIcon, HelpersIcon } from '../../common/concept-icons';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Drawer from '@mui/material/Drawer';
import Fab from '@mui/material/Fab';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { getAiStatus, listAiConversations } from '../../../api/aiApi';
import { checkPageArea, proposePageChanges, recordPageOutcome } from '../../../api/aiPageApi';
import { useAuth } from '../../../context/AuthContext';
import { useI18n } from '../../../i18n/I18nContext';
import { tr } from '../../../i18n/translate';
import type { AiFocus, AssistantPage, PageCheck, PageChange, PageProposals } from '../../../types/vision';
import { Button } from '../../common/Button';
import { ErrorMessage } from '../../common/ErrorMessage';
import { AiStatusNotice } from '../AiStatusNotice';
import { AiFailed } from '../AiStateLine';
import { aiFailureText, useAiState } from '../aiState';
import { LazyDreamCoachChat } from '../LazyDreamCoachChat';
import { SuggestionRating } from '../SuggestionRating';
import { aiOnFor, basedOn } from '../aiFocus';
import { PageChangeCard } from './PageChangeCard';
import { openAssistant, registerAssistantFocus } from '../assistant/assistantBridge';
import { MESSAGE_FIELD_LABELS, OBSTACLE_FIELD_LABELS, PAGE_LABELS, helpFor } from './pageHelp';
import { ICON_SIZE } from '../../../design/sizes';

/** What the assistant is helping with: an area of the page, and optionally one item. */
export type PageTopic = { area: string; itemId?: number | null; title?: string | null };

/**
 * AH-FR-05, AH-FR-06: the form on screen. read gives what the participant has
 * typed but not saved; apply fills one field when a card is applied.
 */
export type PageFormSource = {
  itemId?: number | null;
  read: () => Record<string, string>;
  apply: (field: string, value: string) => void;
  /** A label for a field the page names itself, such as a module's exercise fields. */
  fieldLabel?: (field: string) => string | undefined;
};

type ContextValue = { openFor: (topic: PageTopic) => void };

const PageAssistantContext = createContext<ContextValue | null>(null);

type Props = {
  page: AssistantPage;
  /** The item the whole page is about, such as the module number on a module page. */
  itemId?: number | null;
  /** The area the participant is working on; the panel follows it unless they keep the topic (AH-FR-03). */
  current?: PageTopic | null;
  /** The open form, or null when no form is open. */
  form?: PageFormSource | null;
  children: ReactNode;
};

const PAGE_TOPIC: PageTopic = { area: 'page' };

/** V15 (AH-FR-11): the conversation tag for a page and item, the same one the server uses. */
export function pageSection(page: AssistantPage, itemId?: number | null) {
  return `PAGE:${page}${itemId === null || itemId === undefined ? '' : `:${itemId}`}`;
}

/**
 * V15 Phase 1 (AH-FR-01 to AH-FR-12): the page assistant on the Modules,
 * Assessment, Obstacles, Communication and Work Style pages. Wraps the page.
 * The panel opens beside the page on wide screens, over any open form so the
 * form stays in view, and full screen on a phone. It shows the program's own
 * help and the area's rule checks (both work without AI), change cards that
 * only fill the form, and a chat that knows the page, item and unsaved form.
 * On these pages it takes the place of the Dream Coach button.
 */
export function PageAssistantProvider({ page, itemId = null, current = null, form = null, children }: Readonly<Props>) {
  const { token } = useAuth();
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('sm'));
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState<PageTopic>(current ?? PAGE_TOPIC);
  const [keepTopic, setKeepTopic] = useState(false);
  // V113 (BR-3): the cards of each area stay while the page is open; the panel itself goes when it is closed.
  const [kept, setKept] = useState<Record<string, KeptProposals | null>>({});
  const returnFocus = useRef<HTMLElement | null>(null);
  const formRef = useRef<PageFormSource | null>(form);
  formRef.current = form;
  const keepTopicRef = useRef(keepTopic);
  keepTopicRef.current = keepTopic;
  // V84 (D-84-6, FR-84-19): while the assistant's tools are on for the person, the one Assistant takes this page.
  const [handedOver, setHandedOver] = useState(false);
  const handedOverRef = useRef(handedOver);
  handedOverRef.current = handedOver;

  useEffect(() => {
    if (!token) {
      return;
    }
    let live = true;
    getAiStatus(token).then((status) => live && setHandedOver(status.assistantTools === true)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [token]);

  useEffect(() => {
    if (!handedOver) {
      return undefined;
    }
    return registerAssistantFocus({ page, itemId: current?.itemId ?? itemId, form: formRef });
  }, [handedOver, page, itemId, current?.itemId]);

  // AH-FR-03: follow the participant to another item unless they keep the earlier topic.
  useEffect(() => {
    if (!keepTopicRef.current) {
      setTopic(current ?? PAGE_TOPIC);
    }
  }, [current?.area, current?.itemId]); // eslint-disable-line react-hooks/exhaustive-deps

  const openFor = useCallback((next: PageTopic) => {
    if (handedOverRef.current) {
      openAssistant();
      return;
    }
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setTopic(next);
    setKeepTopic(false);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    // AH-NFR-09: back to the button that opened the panel.
    window.setTimeout(() => returnFocus.current?.focus?.(), 0);
  }, []);

  const value = useMemo(() => ({ openFor }), [openFor]);

  return (
    <PageAssistantContext.Provider value={value}>
      {children}
      {token && !handedOver && (
        <>
          <Drawer
            anchor="right"
            open={open}
            onClose={close}
            // Over any open form dialog. On wide screens there is no backdrop, so the form stays in view beside it.
            hideBackdrop={wide}
            sx={{ zIndex: (muiTheme) => muiTheme.zIndex.modal + 2 }}
            slotProps={{ paper: { sx: { width: { xs: '100%', sm: 440 }, p: 2, boxShadow: 'var(--style-shadow-overlay)' }, 'aria-label': tr('Assistant') } }}
          >
            {open && (
              <AssistantPanel token={token} page={page} pageItemId={itemId} topic={topic} formRef={formRef}
                keepTopic={keepTopic} onKeepTopic={setKeepTopic} onClose={close}
                proposals={kept[pageTopicKey(topic)] ?? null}
                onProposals={(key, change) => setKept((all) => ({ ...all, [key]: change(all[key] ?? null) }))} />
            )}
          </Drawer>
          {!open && (
            <Fab className="dream-coach-fab" color="primary" aria-label={tr('Open the assistant')} onClick={() => openFor(current ?? PAGE_TOPIC)}
              sx={{ zIndex: (muiTheme) => muiTheme.zIndex.modal + 1 }}>
              <CoachIcon size={ICON_SIZE.bar} />
            </Fab>
          )}
        </>
      )}
    </PageAssistantContext.Provider>
  );
}

/** AH-FR-02: the page header's Help button. Renders nothing outside a PageAssistantProvider. */
export function PageHelpButton() {
  const context = useContext(PageAssistantContext);
  if (!context) {
    return null;
  }
  return (
    <MuiButton variant="outlined" startIcon={<HelpersIcon size={ICON_SIZE.control} />} onClick={() => context.openFor(PAGE_TOPIC)}
      sx={{ minHeight: 40 }}>
      {tr('Help')}
    </MuiButton>
  );
}

/** AH-FR-02: opens the assistant focused on one area. Renders nothing outside a PageAssistantProvider. */
export function HelpWithThis({ area, itemId, title, label, compact = false }: Readonly<PageTopic & { label?: string; compact?: boolean }>) {
  const context = useContext(PageAssistantContext);
  if (!context) {
    return null;
  }
  const topic = label ?? title;
  // WCAG 2.5.3: the spoken name starts with the words on the button, so "Help with this" can be said to press it.
  const ariaLabel = topic ? `${tr('Help with this')}: ${topic}` : tr('Help with this');
  const handleClick = (event: { preventDefault: () => void; stopPropagation: () => void }) => {
    // A Help button inside a clickable row or label must not also trigger it.
    event.preventDefault();
    event.stopPropagation();
    context.openFor({ area, itemId, title: title ?? label });
  };
  if (compact) {
    // Table rows: an icon only, still at least 40 px to tap (AH-NFR-10).
    return (
      <IconButton size="small" aria-label={ariaLabel} title={tr('Help with this')} onClick={handleClick} sx={{ minWidth: 40, minHeight: 40 }}>
        <HelpersIcon size={ICON_SIZE.control} />
      </IconButton>
    );
  }
  return (
    <MuiButton size="small" variant="text" startIcon={<HelpersIcon size={ICON_SIZE.inline} />} aria-label={ariaLabel} onClick={handleClick}
      sx={{ minHeight: 40, alignSelf: 'flex-start' }}>
      {tr('Help with this')}
    </MuiButton>
  );
}

type PanelProps = {
  token: string;
  page: AssistantPage;
  pageItemId: number | null;
  topic: PageTopic;
  formRef: { current: PageFormSource | null };
  keepTopic: boolean;
  onKeepTopic: (keep: boolean) => void;
  onClose: () => void;
  proposals: KeptProposals | null;
  onProposals: (key: string, change: (current: KeptProposals | null) => KeptProposals | null) => void;
};

type ShownCard = PageChange & { id: number };
type KeptProposals = PageProposals & { cards: ShownCard[] };
const pageTopicKey = (topic: PageTopic) => `${topic.area}:${topic.itemId ?? ''}`;

function AssistantPanel({ token, page, pageItemId, topic, formRef, keepTopic, onKeepTopic, onClose, proposals, onProposals }: Readonly<PanelProps>) {
  const { language } = useI18n();
  const { pathname } = useLocation();
  const help = helpFor(page, topic.area);
  const itemId = topic.itemId ?? formRef.current?.itemId ?? pageItemId;
  const aiState = useAiState(token);
  const { status, setStatus } = aiState;
  const [check, setCheck] = useState<PageCheck | null>(null);
  const [checkFailed, setCheckFailed] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [suggestFailed, setSuggestFailed] = useState(false);
  const [applied, setApplied] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);

  const request = useCallback(() => ({
    page,
    area: topic.area,
    itemId: itemId ?? null,
    form: formRef.current?.read() ?? {},
  }), [page, topic.area, itemId, formRef]);

  useEffect(() => {
    // AH-NFR-09: focus moves into the panel when it opens.
    headingRef.current?.focus();
  }, []);

  const runCheck = useCallback(() => {
    setCheckFailed(false);
    checkPageArea(token, request()).then(setCheck).catch(() => {
      setCheck(null);
      setCheckFailed(true);
    });
  }, [token, request]);

  // AH-FR-10: the area's own checks, read again when the topic changes.
  useEffect(() => {
    runCheck();
  }, [runCheck]);

  // A new topic shows its own cards (V113, BR-3), and picks up its own conversation (AH-FR-11).
  useEffect(() => {
    setError('');
    setApplied('');
    setConversationId(null);
    if (!status?.available) {
      return undefined;
    }
    let cancelled = false;
    listAiConversations(token, { pageSection: pageSection(page, itemId) })
      .then((list) => !cancelled && setConversationId(list[0]?.id ?? null))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [token, page, itemId, topic.area, status?.available]);

  async function suggest() {
    const key = pageTopicKey(topic);
    setBusy(true);
    setSuggestFailed(false);
    setError('');
    setApplied('');
    try {
      const answer = await proposePageChanges(token, language, request());
      onProposals(key, () => ({ ...answer, cards: answer.changes.map((change, index) => ({ ...change, id: index })) }));
    } catch (suggestError) {
      setSuggestFailed(true);
      setError(aiFailureText(suggestError));
    } finally {
      setBusy(false);
      void aiState.refresh();
    }
  }

  function apply(card: ShownCard, value: string, edited: boolean) {
    const source = formRef.current;
    if (!source) {
      setError(tr('Open the form first, then apply the suggestion.'));
      return;
    }
    // AH-FR-06: fills the form only; the page's own Save stores it.
    source.apply(card.field, value);
    if (proposals?.requestId) {
      // Counts only; a failure here must not undo what the participant chose.
      recordPageOutcome(token, proposals.requestId, edited ? 0 : 1, edited ? 1 : 0).catch(() => undefined);
    }
    setApplied(tr('Added to the form. Nothing is saved until you press Save.'));
    dismiss(card.id);
  }

  function dismiss(id: number) {
    onProposals(pageTopicKey(topic), (current) => (current ? { ...current, cards: current.cards.filter((card) => card.id !== id) } : current));
  }

  function fieldLabel(field: string) {
    const label = formRef.current?.fieldLabel?.(field) ?? MESSAGE_FIELD_LABELS[field] ?? OBSTACLE_FIELD_LABELS[field];
    return label ? tr(label) : field;
  }

  const focus = useCallback((): AiFocus => ({
    page: pathname,
    assistantPage: page,
    area: topic.area,
    itemId: itemId ?? null,
    form: formRef.current?.read() ?? {},
  }), [pathname, page, topic.area, itemId, formRef]);

  // AH-FR-57: off when an admin has switched this page off, for everyone or for the person's cohort.
  const aiOn = aiOnFor(status, page);
  const pageOff = Boolean(status?.available) && !aiOn;
  const topicLabel = topic.title ? `${tr(help.label)}: ${topic.title}` : `${tr(PAGE_LABELS[page])} – ${tr(help.label)}`;
  const reason = proposals ? basedOn(proposals.sources) : null;

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="h6" component="h2" tabIndex={-1} ref={headingRef} sx={{ outline: 'none' }}>{tr('Assistant')}</Typography>
        <IconButton aria-label={tr('Close')} onClick={onClose} sx={{ minWidth: 40, minHeight: 40 }}><X size={ICON_SIZE.nav} /></IconButton>
      </Box>
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Helping with: {topic}', { topic: topicLabel })}</Typography>
        <FormControlLabel
          control={<Checkbox size="small" checked={keepTopic} onChange={(event) => onKeepTopic(event.target.checked)} />}
          label={<Typography variant="caption">{tr('Keep this topic when I open something else')}</Typography>}
        />
      </Box>

      <Box component="section" aria-label={tr('What this needs')}>
        <Typography variant="subtitle2" component="h3">{tr('What this needs')}</Typography>
        <Typography variant="body2">{tr(help.needs)}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{tr(help.why)}</Typography>
        <Typography variant="subtitle2" component="h3" sx={{ mt: 1 }}>{tr('Questions to think about')}</Typography>
        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
          {help.questions.map((question) => <li key={question}><Typography variant="body2">{tr(question)}</Typography></li>)}
        </Box>
      </Box>

      {check && check.issues.length > 0 && (
        <Box component="section" aria-label={tr('Checks')}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle2" component="h3">{tr('Checks')}</Typography>
            <MuiButton size="small" onClick={runCheck}>{tr('Check again')}</MuiButton>
          </Box>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {check.issues.map((issue) => (
              <li key={`${issue.field}-${issue.problem}`}>
                <Typography variant="body2">{tr(issue.problem)}{issue.fix ? ` ${tr(issue.fix)}` : ''}</Typography>
              </li>
            ))}
          </Box>
        </Box>
      )}
      {check && check.issues.length === 0 && check.canPropose && (
        <Typography variant="body2" color="text.secondary">{tr('No problems found.')}</Typography>
      )}
      {checkFailed && <ErrorMessage message={tr('The checks could not be loaded.')} tryAgain onRetry={runCheck} />}

      <AiStatusNotice token={token} state={aiState} />
      {pageOff && <Typography variant="caption" color="text.secondary" component="p">{tr('AI suggestions are off on this page.')}</Typography>}

      {(proposals || applied || (aiOn && check?.canPropose)) && (
        <Box component="section" aria-label={tr('Suggested changes')}>
          {aiOn && check?.canPropose && (
            <Button variant="secondary" disabled={busy} onClick={() => void suggest()}>
              {busy ? tr('The assistant is thinking…') : tr('Suggest changes')}
            </Button>
          )}
          {error && (aiOn || !suggestFailed) && (
            <Box sx={{ mt: 1 }}><AiFailed message={error} onRetry={suggestFailed ? () => void suggest() : undefined} busy={busy} /></Box>
          )}
          {/* AH-NFR-09: new answers are announced. */}
          <Box aria-live="polite">
            {applied && <Alert severity="success" sx={{ mt: 1 }}>{applied}</Alert>}
            {proposals && (
              <Stack spacing={1} sx={{ mt: 1 }}>
                {proposals.note && <Typography variant="body2">{proposals.note}</Typography>}
                {proposals.changes.length === 0 && !proposals.note && (
                  <Typography variant="body2" color="text.secondary">{tr('No changes to suggest here.')}</Typography>
                )}
                {proposals.cards.map((card) => (
                  <PageChangeCard key={card.id} change={card} label={fieldLabel(card.field)}
                    onApply={(value, edited) => apply(card, value, edited)} onDismiss={() => dismiss(card.id)} />
                ))}
                {reason && <Typography variant="caption" color="text.secondary">{reason}</Typography>}
                <SuggestionRating token={token} requestId={proposals.requestId} />
              </Stack>
            )}
          </Box>
        </Box>
      )}

      {aiOn && status && (
        <Box component="section" aria-label={tr('Ask about this')}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="subtitle2" component="h3">{tr('Ask about this')}</Typography>
            {conversationId !== null && (
              <Button variant="secondary" onClick={() => setConversationId(null)}>{tr('New conversation')}</Button>
            )}
          </Box>
          <LazyDreamCoachChat
            toolsSwitch={false}
            token={token}
            status={status}
            onStatusChange={setStatus}
            conversationId={conversationId}
            onConversationChange={setConversationId}
            onNewConversation={() => setConversationId(null)}
            focus={focus}
            quickActions={help.quickActions.map((action) => tr(action))}
          />
        </Box>
      )}
    </Stack>
  );
}
