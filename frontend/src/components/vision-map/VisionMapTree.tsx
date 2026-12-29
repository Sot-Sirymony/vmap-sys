import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { isInView } from '../../utils/visibility';
import { ChevronDown, ChevronRight, Plus, Rocket } from 'lucide-react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useNavigate } from 'react-router';
import { listObstacles } from '../../api/obstacleApi';
import { createGoal } from '../../api/goalApi';
import { createStep } from '../../api/stepApi';
import { createTask } from '../../api/taskApi';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { useLatestCallbacks } from '../../hooks/useLatestCallbacks';
import { useToast } from '../../context/ToastContext';
import { useMapDensity } from '../../hooks/useMapDensity';
import { useStoredState } from '../../hooks/useStoredState';
import { tr } from '../../i18n/translate';
import { singleKeysOn } from '../../utils/singleKeys';
import { moonshotTint, moonshotViolet, moonshotVioletDeep } from '../../theme';
import type { Dream, DreamStatus, Goal, Obstacle, TaskItem, VisionStep } from '../../types/vision';
import { computeBlockerRollup, rollupFor } from '../../utils/blockerRollup';
import { canBreakDown, isRepeatedlyBlocked, leavesBlocked } from '../../utils/taskBreakdown';
import { BlockerRollupLink } from '../coaching/BlockerRollupLink';
import { BreakDownDialog } from '../coaching/BreakDownDialog';
import { GetHelpWindow } from '../obstacles/GetHelpWindow';
import { STUCK_ACTIONS } from '../../utils/terms';
import { GapStepDialog } from '../coaching/GapStepDialog';
import { WhatChangedDialog } from '../coaching/WhatChangedDialog';
import { RowNoteLine } from '../common/RowValue';
import { RowActionsMenu } from '../common/RowActionsMenu';
import { useVisibilityChange } from '../common/VisibilityControl';
import { usePlanRecordDrawer } from '../record-detail/usePlanRecordDrawer';
import { DreamEditDialog } from './DreamEditDialog';
import { ProgressCell } from './ProgressCell';
import { explainProgress } from '../progress/progressParts';
import { AddLink, AddSlot, PlanAddRow, type AddKind, type DateFallback } from './tree/TreeAddRows';
import {
  ArchivedReason, AttentionMarkers, DreamSummary, Highlight, MapNudge, RowFeedbackLine, RowStatus, RowTitle, SelectBox,
} from './tree/TreeRowParts';
import { archiveQuestion, deleteQuestion, PLAN_KIND } from '../../utils/archiveTexts';
import { typingIn } from '../../utils/typingIn';
import { DreamCard, TitleMenu, type DreamPicker } from './tree/DreamCard';
import { KeptRow } from './tree/KeptRow';
import { PlanRow } from './tree/PlanRow';
import { ColumnNames, PlanValues, TickBox } from './tree/TreeCells';
import { useInlineValues } from './tree/useInlineValues';
import { useRowDrag, type DragInfo } from './tree/useRowDrag';
import { SCREEN_READER_ONLY, TreeSelectionBar } from './tree/TreeSelectionBar';
import type { PageTools } from './tree/PageTools';
import { TreeToolbar, type PhoneTreeTools } from './tree/TreeToolbar';
import { PhoneStatusChip, PhoneStatusSheet, type StatusSheetTarget } from './tree/PhoneControls';
import { MoveToDialog } from '../move/MoveToDialog';
import { dreamOf, type MoveItem } from '../move/moveTargets';
import { mapAddress, showState } from '../../utils/mapAddress';
import { useShownRow } from './tree/useShownRow';
import {
  attentionCounts, DREAM_KEY, expandUnder, findMatchKeys, firstFold, flattenRows, foldKeys, goalKey, indexPlan, isBlocked, isFiltering, isLate,
  localIsoDate, planCounts, stepKey, taskKey, visibleTree, focusTree, countShown, type TreeFocus, type Attention, type FoldChoice, type QuickFilter, type RowInfo, type RowKind,
} from './tree/treeModel';
import { useTreeMutations } from './tree/useTreeMutations';
import { moveKey } from '../../utils/reorder';
import type { MoveKind } from '../../api/planMoveApi';
import { ICON_SIZE } from '../../design/sizes';
import type { SharedView } from './VisionMapTimeline';
import { mapViewKey } from './timeline/timelineViewStore';
import './VisionMapTree.css';

type VisionMapTreeProps = {
  dream: Dream;
  visionAreaName: string;
  /** V115 (FR-115-03): every dream, so that an item can move to another one. */
  allDreams?: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  token: string;
  onDataChange: () => Promise<void>;
  /** Fired after the dream itself is permanently deleted — nothing is left to show here. */
  onDreamPermanentlyDeleted?: () => void;
  /** The page's priority and status filters ('' = none). The dream row always shows. */
  priorityFilter?: string;
  statusFilter?: string;
  /** FR-47-04: clears the page's own filters, for "Clear filters" when nothing matches. */
  onClearPageFilters?: () => void;
  /** V54 (FR-54-05): See them on the Plan checklist opens the tree folded to one level (?fold=). */
  initialFold?: FoldChoice;
  /**
   * V16 (TL-FR-27): asks the tree to open one record for editing, so the
   * timeline edits in the same place. A new `nonce` repeats the request.
   */
  editRequest?: { kind: 'dream' | 'goal' | 'step' | 'task'; id: number; nonce: number } | null;
  /** V16 (TL-FR-31): unfold a dream, goal or step and open its add row. */
  addRequest?: { kind: 'dream' | 'goal' | 'step'; id: number; nonce: number } | null;
  /** V115 (FR-115-17): asks the tree to bring one item into view. A new `nonce` repeats the request. */
  showRequest?: { kind: MoveKind; id: number; nonce: number } | null;
  /** V85: set on a phone; the page's filters, the Dream details sheet and the assistant switch. */
  phone?: PhoneTreeTools;
  /** V101: the page's filters, assistant and dream panel, on a wider screen. */
  page?: PageTools;
  /** V122 (FR-122-02): the other dreams and the links of the dream card. */
  picker?: DreamPicker;
  /** V124 (FR-124-30): Find, kept by the page so that it stays between Map and Timeline. */
  find?: string;
  onFindChange?: (find: string) => void;
  /** V124 (FR-124-01): the Timeline below the dream card, in place of the tree and its tools. */
  timeline?: { render: (shared: SharedView) => ReactNode; onAddGoal: () => void };
};

/** FR-115-09: a drop on a row that cannot take the item. */
const DRAG_REFUSED = {
  goal: 'Dragging changes the order. To put it under another dream, use Move to….',
  step: 'Dragging changes the order. To put it under another goal, use Move to….',
  task: 'Dragging changes the order. To put it under another step, use Move to….',
};

/** Per dream, in this browser (FR-47-19). */
type StoredView = { quick: QuickFilter[]; select: boolean };

const HELP_SEEN_KEY = 'vms-map-help-seen';

function helpSeen(): boolean {
  // V85 (FR-85-21): on a touch screen the help never opens by itself.
  if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) return true;
  try {
    return localStorage.getItem(HELP_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

/**
 * FR-24 and BRD 47: the Vision Map Tree, one dream from goals down to tasks.
 * One accessible tree (role=tree, roving tabindex) with a sticky toolbar to
 * find, filter and fold; add rows opened on demand; and editing in the record
 * detail drawer. V122: a card for the dream, and columns for priority, date,
 * status and progress that are changed where they stand.
 *
 * Keyboard: ↑/↓ move · → open or first child · ← close or parent · Enter
 * rename · Space tick a task · N add · / find · * open all below · - close all · S select · ? help.
 */
export function VisionMapTree({
  dream, visionAreaName, goals, steps, tasks, token, onDataChange, onDreamPermanentlyDeleted,
  priorityFilter = '', statusFilter = '', onClearPageFilters, editRequest = null, addRequest = null, showRequest = null, initialFold, phone, page, picker, allDreams,
  find: findProp, onFindChange, timeline,
}: VisionMapTreeProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { language } = useI18n();
  const { showToast } = useToast();
  const isPhone = useMediaQuery('(max-width:600px)');
  const { feedback, announcement, clearFeedback, markSaved, ...changes } = useTreeMutations({
    token, dream, goals, steps, tasks, onDataChange, onDreamPermanentlyDeleted, showToast,
    onShow: (kind, id, parentId) => act.showMoved(kind, id, parentId),
  });
  const mutations = { feedback, announcement, clearFeedback, markSaved, ...useLatestCallbacks(changes) };
  const drawer = usePlanRecordDrawer(() => void onDataChange());
  const today = localIsoDate();
  const [density, setDensity] = useMapDensity();
  const visibility = useVisibilityChange(onDataChange);
  const dreamOnly = useMemo(() => [dream], [dream]);
  const inline = useInlineValues({
    token, dreams: dreamOnly, goals, steps, tasks, onDataChange,
    openRecord: (kind, id) => (kind === 'dream' ? openDreamEdit() : openEdit(kind, id)),
  });

  // --- What is shown ---
  const [view, setView] = useStoredState<StoredView>(mapViewKey(dream.id), { quick: [], select: false });
  const quick = view.quick ?? [];
  const selectMode = Boolean(view.select) && !timeline;
  const [ownFind, setOwnFind] = useState('');
  const find = findProp ?? ownFind;
  const setFind = onFindChange ?? setOwnFind;
  const [matchIndex, setMatchIndex] = useState(-1);
  const findRef = useRef<HTMLInputElement | null>(null);
  // V102.1: a hidden dream opened by its address shows its plan (FR-102.1-19).
  /** The plan as it is now, for a row that was drawn before its children changed. */
  const planNow = useRef({ goals, steps, tasks });
  planNow.current = { goals, steps, tasks };
  const showHidden = (page ?? phone)?.showHidden !== false || !isInView(dream);
  const ownFilters = { priority: priorityFilter, status: statusFilter, quick, find, today, showHidden };
  // V115 (FR-115-18): the filters are put aside while an item they leave out is shown.
  const shown = useShownRow([priorityFilter, statusFilter, quick.join(), find, showHidden].join('|'));
  const filters = shown.aside
    ? { priority: '', status: '', quick: [], find: '', today, showHidden: showHidden || shown.aside === 'hidden' }
    : ownFilters;
  const filtering = isFiltering(filters);
  const strict = filters.quick.length > 0 || filters.find.trim() !== '';

  const index = useMemo(() => indexPlan(dream, goals, steps, tasks), [dream, goals, steps, tasks]);
  const fullTree = useMemo(() => visibleTree(index, filters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index, priorityFilter, statusFilter, quick.join(), find, today, showHidden, shown.aside]);
  // V85 (FR-85-20): Show only this goal (or step), until Back to the whole dream.
  const [focus, setFocus] = useState<TreeFocus | null>(null);
  const tree = useMemo(() => focusTree(fullTree, focus), [fullTree, focus]);
  const attention = useMemo(() => attentionCounts(index, today), [index, today]);
  const counts = useMemo(() => planCounts(index), [index]);
  const matchKeys = useMemo(() => findMatchKeys(tree, dream, find), [tree, dream, find]);

  // FR-47-02: the fold state is remembered per dream. While Find or a quick
  // filter is on, matches open up; folding then is for that view only, and
  // clearing them brings the remembered state back (FR-47-03).
  // V101 (D-101-5): the first visit shows a large plan down to its steps.
  const [firstCollapsed] = useState(() => firstFold(index));
  const [collapsedKeys, setCollapsedKeys] = useStoredState<string[]>(`vms-map-collapsed-${dream.id}`, firstCollapsed);
  const [filterCollapsed, setFilterCollapsed] = useState<string[]>([]);
  useEffect(() => {
    setFilterCollapsed([]);
    setMatchIndex(-1);
  }, [find, quick.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const collapsedList = strict ? filterCollapsed : collapsedKeys;
  const setCollapsed = strict ? setFilterCollapsed : setCollapsedKeys;
  // FR-115-17: the way to a shown item is open, and what was folded stays remembered.
  const collapsed = new Set(collapsedList.filter((key) => !shown.way.includes(key)));
  const visibleRows = flattenRows(tree, collapsed);

  // --- Rows, focus and selection ---
  const [focusedKey, setFocusedKey] = useState<string>(DREAM_KEY);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [error, setError] = useState('');
  const [addOpen, setAddOpen] = useState<string | null>(null);
  const [lastOwner, setLastOwner] = useStoredState<string>(`vms-map-last-owner-${dream.id}`, '');
  // V101 (FR-101-20): closed at first; a line below the tree names the key until it was opened once.
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpKnown, setHelpKnown] = useState(helpSeen);
  // V122 (FR-122-25): said once, because a double press on a title used to rename.
  const [titleHint, setTitleHint] = useStoredState<'new' | 'show' | 'seen'>('vms-map-title-hint', 'new');
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const rowDrag = useRowDrag({
    onDrop: (dragged, target) => void mutations.drop(dragged, target.id),
    onRefused: ({ kind, id, parentId }) => showToast(tr(DRAG_REFUSED[kind]), {
      kind: 'info', key: 'drag', duration: 10000, untilPageChange: true,
      action: { label: tr('Move to…'), onClick: () => setMoving({ kind, id, title: byId[kind].get(id)?.title ?? '', parentId }) },
    }),
    onOff: filtering ? () => showToast(tr('Dragging is off while a filter or Find is on.'), {
      kind: 'info', key: 'drag', duration: 10000, untilPageChange: true,
      action: { label: tr('Clear filters'), onClick: () => act.clearFilters() },
    }) : undefined,
  });
  const [selected, setSelected] = useState<string[]>([]);

  const [editingDream, setEditingDream] = useState(false);
  const [dreamEditStatus, setDreamEditStatus] = useState<DreamStatus | undefined>(undefined);
  const [breakTask, setBreakTask] = useState<TaskItem | null>(null);
  // V71 (FR-71-14, FR-71-15): Get help from a blocked task or step; the obstacle is saved on it (D-17-1).
  const [helpTask, setHelpTask] = useState<TaskItem | null>(null);
  const [helpStep, setHelpStep] = useState<VisionStep | null>(null);
  const [pendingTaskMove, setPendingTaskMove] = useState<{ task: TaskItem; status: string } | null>(null);
  const [gapSourceStep, setGapSourceStep] = useState<VisionStep | null>(null);
  // V85 (FR-85-12): the phone's status sheet.
  const [statusSheet, setStatusSheet] = useState<{ row: { key: string; kind: RowKind }; target: StatusSheetTarget } | null>(null);
  const [moving, setMoving] = useState<MoveItem | null>(null);
  const movePlan = useMemo(() => ({ dreams: allDreams ?? dreamOnly, goals, steps }), [allDreams, dreamOnly, goals, steps]);

  useEffect(() => {
    if (helpOpen) {
      setHelpKnown(true);
      try {
        localStorage.setItem(HELP_SEEN_KEY, '1');
      } catch {
        // The line is simply shown again next time.
      }
    }
  }, [helpOpen]);

  const byId = useMemo(() => ({
    goal: new Map(goals.map((item) => [item.id, item])),
    step: new Map(steps.map((item) => [item.id, item])),
    task: new Map(tasks.map((item) => [item.id, item])),
  }), [goals, steps, tasks]);

  /** Every row the tree has, keyed like the tick boxes, with whether it is archived. */
  const rowArchived = useMemo(() => {
    const map = new Map<string, boolean>([['d' + dream.id, dream.archived]]);
    goals.forEach((goal) => map.set(goalKey(goal.id), goal.archived));
    steps.forEach((step) => map.set(stepKey(step.id), step.archived));
    tasks.forEach((task) => map.set(taskKey(task.id), task.archived));
    return map;
  }, [dream.id, dream.archived, goals, steps, tasks]);
  // A ticked row that is no longer shown (e.g. "Show archived" turned off) drops out of the selection.
  useEffect(() => {
    setSelected((current) => {
      const kept = current.filter((key) => rowArchived.has(key));
      return kept.length === current.length ? current : kept;
    });
  }, [rowArchived]);

  // V17 BL-FR-15: what blocks the steps and tasks under each goal and the dream.
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  useEffect(() => {
    let live = true;
    listObstacles(token)
      .then((loaded) => { if (live && Array.isArray(loaded)) setObstacles(loaded); })
      .catch(() => { /* The count is a convenience; the map works without it. */ });
    return () => {
      live = false;
    };
  }, [token, tasks]);
  const blockerRollup = useMemo(() => computeBlockerRollup({ obstacles, tasks, steps, goals }), [obstacles, tasks, steps, goals]);

  function setQuick(next: QuickFilter[]) {
    setView({ ...view, quick: next });
  }

  function toggleQuick(filter: QuickFilter) {
    setQuick(quick.includes(filter) ? quick.filter((item) => item !== filter) : [...quick, filter]);
  }

  /** FR-47-05: a part of the dream summary turns its filter on. */
  function showOnly(filter: QuickFilter) {
    if (!quick.includes(filter)) setQuick([...quick, filter]);
  }

  /** FR-47-08: leaving Select clears the selection (AC-47-17). */
  function toggleSelect() {
    if (selectMode) setSelected([]);
    setView({ quick, select: !selectMode });
  }

  function clearFilters() {
    setQuick([]);
    setFind('');
    onClearPageFilters?.();
  }

  function fold(choice: FoldChoice) {
    shown.forgetWay();
    setCollapsed(foldKeys(choice, index));
  }

  // V54: the asked-for fold, once the plan's goals have loaded.
  const initialFoldDone = useRef(false);
  useEffect(() => {
    if (initialFold && !initialFoldDone.current && goals.length > 0) {
      initialFoldDone.current = true;
      fold(initialFold);
    }
  }, [initialFold, goals.length]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggleCollapsed(key: string) {
    if (shown.way.includes(key)) {
      shown.forgetWay(key);
      if (!collapsedList.includes(key)) setCollapsed([...collapsedList, key]);
      return;
    }
    setCollapsed(collapsed.has(key) ? collapsedList.filter((item) => item !== key) : [...collapsedList, key]);
  }

  function expand(key: string) {
    if (collapsed.has(key)) setCollapsed(collapsedList.filter((item) => item !== key));
  }

  /** FR-101-20: opened with the key or the line below the tree, both far from where the help stands. */
  function openHelp() {
    setHelpOpen(true);
    setTimeout(() => document.querySelector<HTMLElement>('.map-help button')?.focus(), 0);
  }

  function focusRow(key: string) {
    setFocusedKey(key);
    rowRefs.current.get(key)?.focus();
  }

  /** After the row is drawn again. Not when the map is gone by then. */
  const focusTimer = useRef<number | undefined>(undefined);
  function focusRowSoon(key: string) {
    window.clearTimeout(focusTimer.current);
    focusTimer.current = window.setTimeout(() => focusRow(key), 50);
  }
  useEffect(() => () => window.clearTimeout(focusTimer.current), []);

  /** FR-47-03: Enter / Shift+Enter in Find moves to the next or previous match. */
  function jump(direction: 1 | -1) {
    if (matchKeys.length === 0) return;
    const next = matchIndex === -1
      ? (direction === 1 ? 0 : matchKeys.length - 1)
      : (matchIndex + direction + matchKeys.length) % matchKeys.length;
    setMatchIndex(next);
    setFilterCollapsed([]);
    setTimeout(() => {
      const element = rowRefs.current.get(matchKeys[next]);
      setFocusedKey(matchKeys[next]);
      element?.scrollIntoView?.({ block: 'center' });
      findRef.current?.focus();
    }, 0);
  }

  function idOf(key: string): number {
    return key === DREAM_KEY ? dream.id : Number(key.slice(1));
  }

  function titleOf(row: { key: string; kind: RowKind }): string {
    if (row.kind === 'dream') return dream.title;
    return byId[row.kind].get(idOf(row.key))?.title ?? '';
  }

  /** V94: a row's code and title, for a list of rows that could not be changed. */
  function rowName({ kind, id }: { kind: RowKind; id: number }): string {
    const record = kind === 'dream' ? dream : byId[kind].get(id);
    return record ? `${record.code} · ${record.title}` : '';
  }

  function archivedOf(row: { key: string; kind: RowKind }): boolean {
    if (row.kind === 'dream') return dream.archived;
    return byId[row.kind].get(idOf(row.key))?.archived ?? false;
  }

  // --- Adding (FR-47-09 to FR-47-11) ---

  /** The parent whose add row N opens: a task adds beside itself, under its step. */
  function openAdd(row: RowInfo) {
    const key = row.kind === 'task' ? row.parentKey : row.key;
    if (!key) return;
    expand(key);
    if (addOpen === key) {
      document.querySelector<HTMLInputElement>(`[data-add-for="${key}"] input`)?.focus();
    }
    setAddOpen(key);
  }

  function closeAdd(key: string, escape: boolean) {
    setAddOpen((current) => (current === key ? null : current));
    if (escape) setTimeout(() => focusRow(key), 0);
  }

  function stepFallback(goal: Goal): DateFallback | null {
    if (goal.targetDate) return { date: goal.targetDate, parent: 'goal' };
    return dream.targetDate ? { date: dream.targetDate, parent: 'dream' } : null;
  }

  function taskFallback(step: VisionStep): DateFallback | null {
    if (step.targetDate) return { date: step.targetDate, parent: 'step' };
    const goal = byId.goal.get(step.goalId);
    return goal ? stepFallback(goal) : (dream.targetDate ? { date: dream.targetDate, parent: 'dream' } : null);
  }

  function addRow(kind: AddKind, parentKey: string, fallback: DateFallback | null,
    onCreate: (title: string, owner: string, date: string | undefined, offset: number, saveNumber: string) => Promise<void>) {
    return (
      <div data-add-for={parentKey}>
        <PlanAddRow kind={kind} defaultOwner={lastOwner || user?.fullName || ''} fallback={fallback}
          onCreate={onCreate} onDone={onDataChange} onClose={(escape) => closeAdd(parentKey, escape)} onOwnerUsed={setLastOwner} />
      </div>
    );
  }

  /** The end of a parent's children: its add row when open, else its add link (inside the nudge when empty). */
  function addSlot(level: number, kind: AddKind, parentKey: string, parentTitle: string, nudge: ReactNode | null, row: ReactNode) {
    const link = <AddLink kind={kind} parentTitle={parentTitle} onOpen={() => setAddOpen(parentKey)} />;
    let content: ReactNode = link;
    if (addOpen === parentKey) content = row;
    else if (nudge) content = nudge;
    return <AddSlot level={level}>{content}</AddSlot>;
  }

  // --- Requests from the timeline (TL-FR-27, TL-FR-31) ---
  const handledAdd = useRef(addRequest?.nonce);
  useEffect(() => {
    if (!addRequest || addRequest.nonce === handledAdd.current) return;
    handledAdd.current = addRequest.nonce;
    const key = addRequest.kind === 'dream' ? DREAM_KEY : `${addRequest.kind[0]}${addRequest.id}`;
    expand(key);
    setAddOpen(key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addRequest?.nonce]);

  const handledEdit = useRef(editRequest?.nonce);
  useEffect(() => {
    if (!editRequest || editRequest.nonce === handledEdit.current) return;
    handledEdit.current = editRequest.nonce;
    if (editRequest.kind === 'dream') openDreamEdit();
    else openEdit(editRequest.kind, editRequest.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRequest?.nonce]);

  // --- An item brought into view (FR-115-17, FR-115-18) ---

  function showRow(kind: MoveKind, id: number) {
    const record = byId[kind].get(id);
    if (!record) return;
    const step = kind === 'task' ? byId.step.get((record as TaskItem).stepId) : undefined;
    const goalId = kind === 'step' ? (record as VisionStep).goalId : step?.goalId;
    const way = [DREAM_KEY, ...(goalId === undefined ? [] : [goalKey(goalId)]), ...(step ? [stepKey(step.id)] : [])];
    const key = `${kind[0]}${id}`;
    const seen = flattenRows(visibleTree(index, ownFilters), new Set()).some((row) => row.key === key);
    const leftOut = isInView(record) || showHidden ? 'filter' : 'hidden';
    setFocus(null);
    shown.show(key, way, seen ? null : leftOut, () => {
      rowRefs.current.get(key)?.scrollIntoView?.({ block: 'center' });
      focusRow(key);
    });
  }

  function showMoved(kind: MoveKind, id: number, parentId: number) {
    const target = dreamOf(kind, parentId, { goals, steps });
    if (target === dream.id || target === undefined) showRow(kind, id);
    else navigate(mapAddress(target, kind, id), { state: showState() });
  }

  const handledShow = useRef(0);
  useEffect(() => {
    if (!showRequest || showRequest.nonce === handledShow.current) return;
    handledShow.current = showRequest.nonce;
    showRow(showRequest.kind, showRequest.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showRequest?.nonce]);

  function openDreamEdit(status?: DreamStatus) {
    setDreamEditStatus(status);
    setEditingDream(true);
  }

  /** The bar of a record, for the focus after the drawer that was opened on the Timeline. */
  function timelineBar(kind: string, id: number): HTMLElement | undefined {
    return document.querySelector<HTMLElement>(`[data-row-key="${kind}-${id}"] .vm-timeline__bar`) ?? undefined;
  }

  /** FR-47-12: goals, steps and tasks are edited in the record detail drawer. */
  function openEdit(kind: 'goal' | 'step' | 'task', id: number) {
    const key = `${kind[0]}${id}`;
    setFocusedKey(key);
    drawer.open(kind, id, () => (timeline ? timelineBar(kind, id) : rowRefs.current.get(key)));
  }

  // --- Inline changes ---

  function startRename(row: { key: string; kind: RowKind }) {
    setEditingKey(row.key);
    setEditValue(titleOf(row));
  }

  async function saveRename(row: { key: string; kind: RowKind }) {
    const title = editValue.trim();
    setEditingKey(null);
    if (title && title !== titleOf(row)) {
      await mutations.rename(row.kind, idOf(row.key), title);
    }
    focusRowSoon(row.key);
  }

  function changeStatus(row: { key: string; kind: RowKind }, status: string, progress?: number) {
    // FR-55.1: a High/Critical moonshot dream's first move to Active needs the decision checklist.
    if (row.kind === 'dream' && status === 'ACTIVE' && !dream.decisionGateClearedAt
      && dream.moonshot && (dream.priority === 'HIGH' || dream.priority === 'CRITICAL')) {
      openDreamEdit('ACTIVE');
      return;
    }
    const task = row.kind === 'task' ? byId.task.get(idOf(row.key)) : undefined;
    if (task && leavesBlocked(task.status, status)) {
      setPendingTaskMove({ task, status });
      return;
    }
    void mutations.applyStatus(row.kind, idOf(row.key), status, progress);
  }

  /** FR-122-20 to FR-122-22: a tick is a change of status, with every rule of one. Taking it away sets 0% too. */
  function tick(row: { key: string; kind: RowKind }, done: boolean) {
    if (mutations.feedback[row.key]?.kind === 'saving') return;
    if (done) changeStatus(row, 'COMPLETED');
    else changeStatus(row, 'NOT_STARTED', 0);
  }

  function select(key: string, checked: boolean) {
    setSelected((current) => (checked ? [...current, key] : current.filter((item) => item !== key)));
  }

  /** Space ticks a task, or selects any row while Select is on. */
  function pressSpace(row: RowInfo) {
    const key = row.kind === 'dream' ? dreamKey : row.key;
    if (selectMode) select(key, !selected.includes(key));
    else if (row.kind === 'task' && !archivedOf(row)) tick(row, byId.task.get(idOf(row.key))?.status !== 'COMPLETED');
  }

  /** Every record under one parent, in order, as the menu and the keys move among them. */
  const siblingIds = {
    goals: () => index.dreamGoals.map((goal) => goal.id),
    steps: (goalId: number) => index.stepsOf(goalId).map((step) => step.id),
    tasks: (stepId: number) => index.tasksOf(stepId).map((task) => task.id),
  };

  /** V116 (FR-116-27): a letter or sign alone, while those are switched off. Space goes on ticking. */
  const isSingleKeyOff = (event: KeyboardEvent) => event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !singleKeysOn();

  /** V116 (FR-116-17): Alt and an arrow move the row among its siblings, as Move up and Move down do. */
  function moveRowBy(row: RowInfo, delta: 1 | -1) {
    if (row.kind === 'dream' || archivedOf(row)) return;
    const id = idOf(row.key);
    const step = byId.step.get(id);
    const task = byId.task.get(id);
    if (row.kind === 'goal') void mutations.moveBy('goal', dream.id, siblingIds.goals(), id, delta);
    else if (row.kind === 'step' && step) void mutations.moveBy('step', step.goalId, siblingIds.steps(step.goalId), id, delta);
    else if (row.kind === 'task' && task) void mutations.moveBy('task', task.stepId, siblingIds.tasks(task.stepId), id, delta);
  }

  function handleTreeKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    const delta = moveKey(event);
    const moved = delta && visibleRows.find((row) => row.key === target.closest<HTMLElement>('[data-row-key]')?.dataset.rowKey);
    if (delta && moved) {
      event.preventDefault();
      moveRowBy(moved, delta);
      return;
    }
    // Only from the rows themselves; typing in a box behaves as typing. Find also opens from a control in a row, such as the tick circle.
    if (!target.dataset.rowKey) {
      if (event.key === '/' && singleKeysOn() && !event.defaultPrevented && event.currentTarget.contains(target) && !typingIn(target)) {
        event.preventDefault();
        findRef.current?.focus();
      }
      return;
    }
    const position = visibleRows.findIndex((row) => row.key === target.dataset.rowKey);
    if (position === -1) return;
    if (isSingleKeyOff(event)) return;
    const row = visibleRows[position];
    const archived = archivedOf(row);
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      const next = visibleRows[position + (key === 'ArrowDown' ? 1 : -1)];
      if (next) focusRow(next.key);
    } else if (key === 'ArrowRight') {
      event.preventDefault();
      if (row.collapsible && collapsed.has(row.key)) expand(row.key);
      else if (visibleRows[position + 1]?.parentKey === row.key) focusRow(visibleRows[position + 1].key);
    } else if (key === 'ArrowLeft') {
      event.preventDefault();
      if (row.collapsible && !collapsed.has(row.key)) toggleCollapsed(row.key);
      else if (row.parentKey) focusRow(row.parentKey);
    } else if (key === 'Enter' || key === 'F2') {
      event.preventDefault();
      if (!archived) startRename(row);
    } else if (key === ' ') {
      event.preventDefault();
      pressSpace(row);
    } else if (key === 'n' || key === 'N') {
      event.preventDefault();
      if (!archived) openAdd(row);
    } else if (key === '/' || ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'f')) {
      event.preventDefault();
      findRef.current?.focus();
    } else if (key === '*') {
      event.preventDefault();
      setCollapsed(expandUnder(row.key, collapsedList, index));
    } else if (key === '-') {
      event.preventDefault();
      fold('collapseAll');
      focusRow(DREAM_KEY);
    } else if (key === 's' || key === 'S') {
      event.preventDefault();
      toggleSelect();
    } else if (key === '?') {
      event.preventDefault();
      openHelp();
    }
  }

  // --- Row building blocks ---

  function openTitle(row: { key: string; kind: RowKind }) {
    if (titleHint === 'new' && !isPhone) setTitleHint('show');
    if (row.kind === 'dream') openDreamEdit();
    else openEdit(row.kind, idOf(row.key));
  }

  /** What a row calls. A row is drawn again only when it changes (KeptRow), so these are always the newest. */
  const act = useLatestCallbacks({
    toggleCollapsed, select, saveRename, focusRow, focusRowSoon, startRename, openTitle, openAdd, openEdit, changeStatus, tick, showMoved, clearFilters,
    hide: (kind: RowKind, id: number) => visibility.change(PLAN_KIND[kind], id, true),
    refresh: () => onDataChange(),
  });

  /** Everything any row shows that is not its own record, for KeptRow. */
  function shownBy(kind: 'goal' | 'step' | 'task', key: string, id: number): unknown[] {
    const change = inline.rows[kind];
    return [
      language, today, find, filtering, selectMode, isPhone, focus?.kind, focus?.id,
      focusedKey === key, editingKey === key ? editValue : null, selected.includes(key), collapsed.has(key), rowClass(key), mutations.feedback[key],
      change.note(id), change.phase(id, 'PRIORITY'), change.phase(id, 'DATE'),
      change.shown(id, 'PRIORITY', undefined), change.shown(id, 'DATE', undefined),
    ];
  }

  function rowProps(row: RowInfo, drag?: DragInfo) {
    const base = {
      role: 'treeitem',
      'aria-level': row.level + 1,
      'aria-selected': focusedKey === row.key,
      ...(row.collapsible ? { 'aria-expanded': !collapsed.has(row.key) } : {}),
      tabIndex: focusedKey === row.key ? 0 : -1,
      'data-row-key': row.key,
      'data-keep-row': row.key,
      ref: (element: HTMLDivElement | null) => {
        if (element) rowRefs.current.set(row.key, element);
        else rowRefs.current.delete(row.key);
      },
      onFocus: () => setFocusedKey(row.key),
    };
    return drag && !filtering ? { ...base, ...rowDrag.dropProps(drag) } : base;
  }

  function rowClass(key: string, extra = ''): string {
    return `map-row${extra}${rowDrag.dragClass(key)}${matchKeys[matchIndex] === key ? ' map-row--current-match' : ''}${shown.marked === key ? ' map-row--shown' : ''}`;
  }

  function chevron(row: RowInfo) {
    if (!row.collapsible) return <span className="map-chevron map-chevron--spacer" />;
    return (
      <button type="button" className="map-chevron" tabIndex={-1} aria-hidden="true"
        onClick={(event) => { event.stopPropagation(); act.toggleCollapsed(row.key); }}>
        {collapsed.has(row.key) ? <ChevronRight size={ICON_SIZE.control} /> : <ChevronDown size={ICON_SIZE.control} />}
      </button>
    );
  }

  /** FR-122-23: the select boxes are there only while Select is on, and then no tick boxes are. */
  function selectCell(key: string, title: string) {
    if (!selectMode) return null;
    return <SelectBox title={title} checked={selected.includes(key)} onChange={(checked) => act.select(key, checked)} />;
  }

  function titleCell(row: RowInfo, title: string, archived: boolean) {
    if (row.kind === 'dream' && picker && editingKey !== row.key) return <TitleMenu title={dream.title} archived={dream.archived} find={find} current={dream.id} picker={picker} />;
    // FR-122-25: a press on a title opens the record, on every screen.
    return (
      <RowTitle title={title} find={find} archived={archived} editing={editingKey === row.key} value={editValue} onOpen={() => act.openTitle(row)}
        onChange={setEditValue} onSave={() => void act.saveRename(row)}
        onCancel={() => { setEditingKey(null); act.focusRowSoon(row.key); }} />
    );
  }

  /** In ⋮: Rename, and Hide for a record in view (D-122-5). A hidden one keeps its crossed eye in the row. */
  function commonActions(row: { key: string; kind: RowKind }, record: { id: number; archived: boolean; hidden?: boolean; hiddenBy?: Dream['hiddenBy'] }) {
    return [
      // After the menu has given the focus back, or the box would lose it at once.
      { label: tr('Rename'), onClick: () => { setTimeout(() => act.startRename(row), 0); } },
      ...(isInView(record) ? [{ label: tr('Hide'), onClick: () => void act.hide(row.kind, record.id) }] : []),
    ];
  }

  function eyeOf(kind: RowKind, record: { id: number; title: string; archived: boolean; hidden?: boolean; hiddenBy?: Dream['hiddenBy'] }) {
    return isInView(record) ? undefined : { kind: PLAN_KIND[kind], record, onChanged: act.refresh };
  }

  /** FR-122-18: + on a goal or a step opens its add row. */
  function addButton(row: RowInfo, label: string, archived: boolean) {
    if (isPhone || archived) return null;
    return (
      <IconButton size="small" className="map-add-button" aria-label={label} title={label} onClick={() => act.openAdd(row)}>
        <Plus size={ICON_SIZE.control} aria-hidden="true" />
      </IconButton>
    );
  }

  /** While a status is on its way to the server the row shows the new one, with "Saving…" beside it. */
  function statusNow(key: string, status: string): string {
    const feedback = mutations.feedback[key];
    return feedback?.kind === 'saving' ? feedback.status : status;
  }

  function noteOf(kind: RowKind, id: number) {
    const row = inline.rows[kind];
    return <RowNoteLine note={row.note(id)} onClose={() => row.dismiss(id)} />;
  }

  /** `below`: something counts under it, so its percentage is worked out and says from what (V115, FR-115-25). */
  function progressCell(kind: RowKind, record: Dream | Goal | VisionStep | TaskItem, value: number, readOnly: boolean, below = false) {
    const parent = below && kind !== 'task' ? { kind, record: record as Dream | Goal | VisionStep } : null;
    return (
      <ProgressCell token={token} value={value} title={record.title} inWords={kind === 'dream'} readOnly={readOnly}
        explain={parent && (() => explainProgress(parent.kind, parent.record, planNow.current))} custom={Boolean(parent?.record.progressCustom)}
        onSave={(percent) => mutations.saveProgress(kind, record.id, percent)} onUseAuto={() => mutations.useAutoProgress(kind, record.id)} />
    );
  }

  /** A typed percentage stands beside the worked-out one, so its row is drawn again when that changes. */
  function besideTyped(kind: 'goal' | 'step', record: Goal | VisionStep) {
    return record.progressCustom ? explainProgress(kind, record, planNow.current)?.workedOut : null;
  }

  /** V85 (FR-85-12): the status menu on a wide screen; a chip that opens the status sheet on a phone. */
  function statusCell(row: { key: string; kind: RowKind }, value: string, title: string, archived: boolean, task?: TaskItem) {
    const dreamRow = row.kind === 'dream';
    if (!isPhone || archived) {
      return <RowStatus value={value} dreamRow={dreamRow} title={title} archived={archived} onChange={(status) => act.changeStatus(row, status)} />;
    }
    return (
      <PhoneStatusChip value={value} dreamRow={dreamRow} title={title}
        onOpen={() => setStatusSheet({
          row,
          target: { title, value, dreamRow, task: task ? { progress: Number(task.progressPercent), blockerReason: task.blockerReason } : undefined },
        })} />
    );
  }

  /** V85 (FR-85-15), V115 (FR-115-01, NFR-115-05): Move up, Move down and Move to… in ⋮, on every screen. */
  function moveActions(kind: 'goal' | 'step' | 'task', parentId: number, siblingIds: number[], id: number, title: string, archived: boolean) {
    if (archived) return [];
    const at = siblingIds.indexOf(id);
    return [
      ...(at > 0 ? [{ label: tr('Move up'), onClick: () => void mutations.moveBy(kind, parentId, siblingIds, id, -1) }] : []),
      ...(at !== -1 && at < siblingIds.length - 1 ? [{ label: tr('Move down'), onClick: () => void mutations.moveBy(kind, parentId, siblingIds, id, 1) }] : []),
      { label: tr('Move to…'), onClick: () => setMoving({ kind, id, title, parentId }) },
    ];
  }

  /** V85 (FR-85-20): Show only this goal or step, on a phone. */
  function focusAction(kind: 'goal' | 'step', id: number, archived: boolean) {
    if (!isPhone || archived || (focus?.kind === kind && focus.id === id)) return [];
    return [{ label: kind === 'goal' ? tr('Show only this goal') : tr('Show only this step'), onClick: () => setFocus({ kind, id }) }];
  }

  /** V38.6: "3 steps", or null when there is nothing under the row (its progress is then typed). */
  function childCount(count: number, one: string, many: string): string | null {
    if (count === 0) return null;
    return count === 1 ? one : tr(many, { count });
  }

  /** "Saving…" and "Saved" stand beside the title, an error below it. */
  function feedbackOf(key: string, place: 'beside' | 'below') {
    const feedback = mutations.feedback[key];
    if (!feedback || (feedback.kind === 'error') !== (place === 'below')) return null;
    return <RowFeedbackLine feedback={feedback} onDismiss={() => mutations.clearFeedback(key)} />;
  }

  function markers(late: boolean, blocked: boolean, below?: Attention) {
    return <AttentionMarkers late={late} blocked={blocked} below={below} />;
  }

  // --- Dream row ---
  const activeGoals = index.dreamGoals.filter((goal) => !goal.archived);
  const dreamProgress = activeGoals.length === 0 || dream.progressCustom
    ? Number(dream.progressPercent ?? 0)
    : activeGoals.reduce((sum, goal) => sum + Number(goal.progressPercent), 0) / activeGoals.length;
  const dreamRow = visibleRows[0];
  const dreamKey = 'd' + dream.id;

  const moonshotChip = (
    <Chip size="small" icon={<Rocket size={ICON_SIZE.inline} />} label={tr('Moonshot')} className="map-secondary"
      sx={{ bgcolor: moonshotTint, color: moonshotVioletDeep, fontWeight: 700, '& .MuiChip-icon': { color: moonshotViolet } }} />
  );

  function renderTask(original: TaskItem, step: VisionStep) {
    const task = inline.withSaved('task', original);
    const key = taskKey(task.id);
    const row: RowInfo = { key, kind: 'task', level: 3, parentKey: stepKey(step.id), collapsible: false };
    const siblingIds = index.tasksOf(step.id).map((item) => item.id);
    const drag = !task.archived ? { kind: 'task' as const, parentId: step.id, id: task.id, siblingIds } : undefined;
    const status = statusNow(key, task.status);
    return (
      <div className="map-node map-node--task" role="none" key={task.id}>
        <KeptRow shown={[...shownBy('task', key, task.id), task, siblingIds.join()]}>
          {() => (
            <PlanRow kind="task" code={task.code}
              className={rowClass(key, `${status === 'COMPLETED' ? ' map-row--done' : ''}${task.archived ? ' map-row--archived' : ''}`)}
              rowProps={rowProps(row, drag)} grip={drag && !isPhone ? rowDrag.handleProps(drag) : undefined}
              lead={selectCell(key, task.title) ?? (task.archived
                ? <span className="map-tick-space" />
                : <TickBox title={task.title} checked={status === 'COMPLETED'} onChange={(done) => act.tick(row, done)} />)}
              title={titleCell(row, task.title, task.archived)}
              chips={<>
                {markers(isLate(task.dueDate, task, today), isBlocked(task))}
                {feedbackOf(key, 'beside')}
              </>}
              below={<>
                <p className="map-meta map-owner"><Highlight text={task.owner} find={find} /></p>
                {task.blockerReason && task.status === 'BLOCKED' && <p className="map-blocker">{task.blockerReason}</p>}
                <ArchivedReason archived={task.archived} reason={task.archiveReason} />
                {isRepeatedlyBlocked(task) && (
                  <p className="map-blocker">{tr('Blocked {count} times. Break it down, or add an obstacle on this task.', { count: task.blockedCount ?? 0 })}</p>
                )}
                {feedbackOf(key, 'below')}
                {noteOf('task', task.id)}
              </>}
              values={<PlanValues row={inline.rows.task} record={task} date={task.dueDate} task />}
              status={statusCell(row, status, task.title, task.archived, task)}
              progress={progressCell('task', task, Number(task.progressPercent), task.archived || isPhone)}
              actions={<RowActionsMenu
                visibility={eyeOf('task', task)}
                onEdit={() => act.openEdit('task', task.id)}
                onArchive={() => mutations.archive('task', task.id)}
                onRestore={() => mutations.restore('task', task.id)}
                onDeletePermanently={() => mutations.remove('task', task.id)}
                confirmArchive={false}
                confirmDelete={deleteMessage('task', task)}
                archived={task.archived}
                extraActions={[
                  ...(task.status === 'BLOCKED' && !task.archived ? [{ label: tr(STUCK_ACTIONS.getHelp), onClick: () => setHelpTask(task) }] : []),
                  ...(canBreakDown(task) ? [{ label: tr(STUCK_ACTIONS.breakDown), onClick: () => setBreakTask(task) }] : []),
                  ...moveActions('task', step.id, siblingIds, task.id, task.title, task.archived),
                  ...commonActions(row, task),
                ]}
                label={tr('Task actions')}
              />}
            />
          )}
        </KeptRow>
      </div>
    );
  }

  function renderStep(original: VisionStep, shownTasks: TaskItem[], goal: Goal) {
    const step = inline.withSaved('step', original);
    const key = stepKey(step.id);
    const row: RowInfo = { key, kind: 'step', level: 2, parentKey: goalKey(goal.id), collapsible: true };
    const allTasks = index.tasksOf(step.id);
    const taskCount = childCount(allTasks.filter((item) => !item.archived).length, tr('1 task'), '{count} tasks');
    const siblingIds = index.stepsOf(goal.id).map((item) => item.id);
    const drag = !step.archived ? { kind: 'step' as const, parentId: goal.id, id: step.id, siblingIds } : undefined;
    const emptyNudge = !filtering && step.complex && allTasks.length === 0
      ? (
        <MapNudge emphasis action={<AddLink kind="task" parentTitle={step.title} onOpen={() => setAddOpen(key)} />}>
          {tr('This step is marked complex — break it into tasks so each piece is small enough to do.')}
        </MapNudge>
      ) : null;
    return (
      <div className="map-node map-node--step" role="none" key={step.id}>
        <KeptRow shown={[...shownBy('step', key, step.id), step, siblingIds.join(), taskCount, besideTyped('step', step), attention.step(step.id)]}>
          {() => (
            <PlanRow kind="step" code={step.code} className={rowClass(key, step.archived ? ' map-row--archived' : '')}
              rowProps={rowProps(row, drag)} grip={drag && !isPhone ? rowDrag.handleProps(drag) : undefined}
              lead={<>{selectCell(key, step.title)}{chevron(row)}</>}
              title={titleCell(row, step.title, step.archived)}
              chips={<>
                {step.complex && <Chip variant="outlined" size="small" label={tr('Complex')} className="map-secondary" />}
                {/* V101 (FR-101-21): a closed step says what is in it; late and blocked stand beside it. */}
                {collapsed.has(key) && taskCount && <span className="map-task-count">{taskCount}</span>}
                {markers(isLate(step.targetDate, step, today), isBlocked(step), attention.step(step.id))}
                {feedbackOf(key, 'beside')}
              </>}
              below={<>
                <ArchivedReason archived={step.archived} reason={step.archiveReason} />
                {feedbackOf(key, 'below')}
                {noteOf('step', step.id)}
              </>}
              values={<PlanValues row={inline.rows.step} record={step} date={step.targetDate} />}
              status={statusCell(row, statusNow(key, step.status), step.title, step.archived)}
              progress={progressCell('step', step, Number(step.progressPercent), step.archived, taskCount !== null)}
              actions={<>
                {addButton(row, tr('Add a task to {title}', { title: step.title }), step.archived)}
                <RowActionsMenu
                  visibility={eyeOf('step', step)}
                  onEdit={() => act.openEdit('step', step.id)}
                  onArchive={() => mutations.archive('step', step.id)}
                  onRestore={() => mutations.restore('step', step.id)}
                  onDeletePermanently={() => mutations.remove('step', step.id)}
                  confirmDelete={deleteMessage('step', step)}
                  archived={step.archived}
                  confirmArchive={() => archiveMessage('step', step)}
                  extraActions={step.archived ? [] : [
                    ...(step.status === 'BLOCKED' ? [{ label: tr(STUCK_ACTIONS.getHelp), onClick: () => setHelpStep(step) }] : []),
                    // V27 SR-FR-11: trim this step's tasks.
                    { label: tr('Streamline'), onClick: () => navigate(`/streamline/new?stepId=${step.id}&from=PLAN`) },
                    ...(step.resources?.trim() ? [{ label: tr('Turn this gap into a step'), onClick: () => setGapSourceStep(step) }] : []),
                    ...focusAction('step', step.id, step.archived),
                    ...moveActions('step', goal.id, siblingIds, step.id, step.title, step.archived),
                    ...commonActions(row, step),
                  ]}
                  label={tr('Step actions')}
                />
              </>}
            />
          )}
        </KeptRow>
        {!collapsed.has(key) && (
          <div className="map-children" role="group">
            {shownTasks.map((task) => renderTask(task, step))}
            {!step.archived && addSlot(4, 'task', key, step.title, emptyNudge,
              addRow('task', key, taskFallback(step), async (title, owner, date, _offset, saveNumber) => {
                await createTask(token, { stepId: step.id, title, owner, priority: 'MEDIUM', dueDate: date ?? '', status: 'NOT_STARTED', progressPercent: 0 }, saveNumber);
              }))}
          </div>
        )}
      </div>
    );
  }

  function renderGoal(original: Goal, shownSteps: { step: VisionStep; tasks: TaskItem[] }[]) {
    const goal = inline.withSaved('goal', original);
    const key = goalKey(goal.id);
    const row: RowInfo = { key, kind: 'goal', level: 1, parentKey: DREAM_KEY, collapsible: true };
    const allSteps = index.stepsOf(goal.id);
    const stepCount = childCount(allSteps.filter((item) => !item.archived).length, tr('1 step'), '{count} steps');
    const nextSequence = allSteps.reduce((max, step) => Math.max(max, step.sequenceNumber), 0) + 1;
    const siblingIds = index.dreamGoals.map((item) => item.id);
    const drag = !goal.archived ? { kind: 'goal' as const, parentId: dream.id, id: goal.id, siblingIds } : undefined;
    const emptyNudge = !filtering && allSteps.length === 0
      ? (
        <MapNudge action={<AddLink kind="step" parentTitle={goal.title} onOpen={() => setAddOpen(key)} />}>
          {tr('No steps yet — what has to happen, in order, to reach this goal?')}
        </MapNudge>
      ) : null;
    return (
      <div className="map-node map-node--goal" role="none" key={goal.id}>
        <KeptRow shown={[...shownBy('goal', key, goal.id), goal, siblingIds.join(), stepCount, besideTyped('goal', goal), attention.goal(goal.id), rollupFor(blockerRollup.byGoal, goal.id)]}>
          {() => (
            <PlanRow kind="goal" code={goal.code} className={rowClass(key, goal.archived ? ' map-row--archived' : '')}
              rowProps={rowProps(row, drag)} grip={drag && !isPhone ? rowDrag.handleProps(drag) : undefined}
              lead={<>{selectCell(key, goal.title)}{chevron(row)}</>}
              title={titleCell(row, goal.title, goal.archived)}
              chips={<>
                {goal.moonshot && moonshotChip}
                {markers(isLate(goal.targetDate, goal, today), isBlocked(goal), attention.goal(goal.id))}
                {feedbackOf(key, 'beside')}
              </>}
              below={<>
                <ArchivedReason archived={goal.archived} reason={goal.archiveReason} />
                <BlockerRollupLink count={rollupFor(blockerRollup.byGoal, goal.id)} goalId={goal.id} />
                {feedbackOf(key, 'below')}
                {noteOf('goal', goal.id)}
              </>}
              values={<PlanValues row={inline.rows.goal} record={goal} date={goal.targetDate} />}
              status={statusCell(row, statusNow(key, goal.status), goal.title, goal.archived)}
              progress={progressCell('goal', goal, Number(goal.progressPercent), goal.archived, stepCount !== null)}
              actions={<>
                {addButton(row, tr('Add a step to {title}', { title: goal.title }), goal.archived)}
                <RowActionsMenu
                  visibility={eyeOf('goal', goal)}
                  onEdit={() => act.openEdit('goal', goal.id)}
                  onArchive={() => mutations.archive('goal', goal.id)}
                  onRestore={() => mutations.restore('goal', goal.id)}
                  onDeletePermanently={() => mutations.remove('goal', goal.id)}
                  confirmDelete={deleteMessage('goal', goal)}
                  archived={goal.archived}
                  confirmArchive={() => archiveMessage('goal', goal)}
                  // V27 SR-FR-11: trim this goal's steps and tasks.
                  extraActions={goal.archived ? [] : [
                    { label: tr('Streamline'), onClick: () => navigate(`/streamline/new?goalId=${goal.id}&from=PLAN`) },
                    ...focusAction('goal', goal.id, goal.archived),
                    ...moveActions('goal', dream.id, siblingIds, goal.id, goal.title, goal.archived),
                    ...commonActions(row, goal),
                  ]}
                  label={tr('Goal actions')}
                />
              </>}
            />
          )}
        </KeptRow>
        {!collapsed.has(key) && (
          <div className="map-children" role="group">
            {shownSteps.map(({ step, tasks: shown }) => renderStep(step, shown, goal))}
            {!goal.archived && addSlot(3, 'step', key, goal.title, emptyNudge,
              addRow('step', key, stepFallback(goal), async (title, owner, date, offset, saveNumber) => {
                await createStep(token, {
                  goalId: goal.id, title, owner, sequenceNumber: nextSequence + offset, complex: false, priority: 'MEDIUM',
                  startDate: null,
                  targetDate: date, status: 'NOT_STARTED',
                }, saveNumber);
              }))}
          </div>
        )}
      </div>
    );
  }

  const archiveMessage = (kind: 'dream' | 'goal' | 'step', record: { id: number; title: string }) => archiveQuestion(token, PLAN_KIND[kind], record);
  const deleteMessage = (kind: RowKind, record: { id: number; title: string }) => () => deleteQuestion(token, PLAN_KIND[kind], record);

  const dreamNudge = !filtering && index.dreamGoals.length === 0
    ? (
      <MapNudge action={<AddLink kind="goal" parentTitle={dream.title} onOpen={() => setAddOpen(DREAM_KEY)} />}>
        {tr('Start by breaking this dream into goals — the major results that, together, make it real.')}
      </MapNudge>
    ) : null;

  const openAddGoal = timeline ? timeline.onAddGoal : () => openAdd(dreamRow);
  const addGoal = dream.archived || (focus && !timeline) ? undefined : openAddGoal;
  const cardDream = inline.withSaved('dream', dream);
  const cardProps = timeline ? { role: 'group', 'aria-label': dream.title } : { id: 'map-dream-row', ...rowProps(dreamRow) };
  const dreamCard = (
    <div className={rowClass(DREAM_KEY, `${dream.archived ? ' map-row--archived' : ''} map-card`)} {...cardProps}>
      <DreamCard dream={dream} areaName={visionAreaName} counts={counts} picker={picker}
        onAddGoal={addGoal}
        // V85 (FR-85-09): commitment, sharing and Build my plan, in a sheet on a phone.
        onOpenDetails={phone?.onOpenDreamDetails}
        lead={timeline ? null : <>{selectCell(dreamKey, dream.title)}{chevron(dreamRow)}</>}
        title={titleCell(dreamRow, dream.title, dream.archived)}
        chips={<>
          {dream.moonshot && moonshotChip}
          {dream.letterRank && <Chip size="small" variant="outlined" className="map-secondary" label={tr('Rank {rank}', { rank: dream.letterRank })} />}
          {feedbackOf(DREAM_KEY, 'beside')}
        </>}
        values={<PlanValues row={inline.rows.dream} record={cardDream} date={cardDream.targetDate} />}
        status={statusCell(dreamRow, statusNow(DREAM_KEY, dream.status), dream.title, dream.archived)}
        progress={progressCell('dream', dream, dreamProgress, dream.archived, activeGoals.length > 0)}
        attention={<>
          <DreamSummary counts={attention.dream} hasTasks={attention.dream.tasks > 0} onShow={showOnly} />
          {/* On a phone it is in Dream details, and on the goals. */}
          {!isPhone && <BlockerRollupLink count={rollupFor(blockerRollup.byDream, dream.id)} dreamId={dream.id} />}
          <ArchivedReason archived={dream.archived} reason={dream.archiveReason} />
        </>}
        notes={<>{feedbackOf(DREAM_KEY, 'below')}{noteOf('dream', dream.id)}</>}
        menu={<RowActionsMenu
          visibility={eyeOf('dream', dream)}
          onEdit={() => openDreamEdit()}
          onArchive={() => mutations.archive('dream', dream.id)}
          onRestore={() => mutations.restore('dream', dream.id)}
          onDeletePermanently={() => mutations.remove('dream', dream.id)}
          confirmDelete={deleteMessage('dream', dream)}
          archived={dream.archived}
          confirmArchive={() => archiveMessage('dream', dream)}
          extraActions={[
            ...(picker ? [{ label: tr('New dream'), onClick: picker.onNewDream }] : []),
            ...commonActions({ key: DREAM_KEY, kind: 'dream' }, dream),
          ]}
          label={tr('Dream actions')}
        />}
      />
    </div>
  );

  const treeBelow = (
    <>
      <TreeSelectionBar token={token} selected={selected} setSelected={setSelected} rowArchived={rowArchived} steps={steps} tasks={tasks}
        nameOf={rowName}
        selectMode={selectMode} onLeaveSelect={toggleSelect} onDataChange={onDataChange} onDreamPermanentlyDeleted={onDreamPermanentlyDeleted}
        onError={setError} />
      <div
        className={`map-tree${selectMode ? ' map-tree--selecting' : ''}`}
        role="tree"
        tabIndex={-1}
        aria-label={tr('Vision map for {title}', { title: dream.title })}
        aria-owns={collapsed.has(DREAM_KEY) ? 'map-dream-row' : 'map-dream-row map-dream-goals'}
      >
        {!collapsed.has(DREAM_KEY) && (
          <div className="map-goals" role="group" id="map-dream-goals">
            {tree.map(({ goal, steps: shown }) => renderGoal(goal, shown))}
            {filtering && tree.length === 0 && (
              <div role="treeitem" aria-level={2} aria-selected={false} className="map-no-match">
                <p className="map-meta">{tr('Nothing matches')}</p>
                <button type="button" className="map-link-button" onClick={clearFilters}>{tr('Clear filters')}</button>
              </div>
            )}
            {!dream.archived && !focus && addSlot(2, 'goal', DREAM_KEY, dream.title, dreamNudge,
              addRow('goal', DREAM_KEY, null, async (title, _owner, _date, _offset, saveNumber) => {
                await createGoal(token, { dreamId: dream.id, title, priority: 'MEDIUM', status: 'NOT_STARTED', moonshot: false, scheduleMode: 'BOTTOM_UP', startDate: null }, saveNumber);
              }))}
          </div>
        )}
      </div>
      {titleHint === 'show' && (
        <p className="map-keys-line" role="status">
          {tr('A press on a title now opens it. To rename, press Enter on the row, or use Rename in ⋮.')}{' '}
          <button type="button" className="map-link-button" onClick={() => setTitleHint('seen')}>{tr('Got it')}</button>
        </p>
      )}
      {!helpKnown && !isPhone && (
        <p className="map-keys-line map-hint--keys">
          <button type="button" className="map-link-button" onClick={openHelp}>{tr('Press ? for the keys')}</button>
        </p>
      )}
    </>
  );

  return (
    // The card stands above the toolbar and the tree below it, so the tree owns the card by name (FR-122-06).
    <div className={`map-tree-area map-tree-area--${density}`} role="presentation" data-keep-list="map" onKeyDown={handleTreeKeyDown}>
      {dreamCard}
      {!timeline && <TreeToolbar find={find} onFindChange={setFind} findRef={findRef} matchCount={matchKeys.length} matchIndex={matchIndex}
        onJump={jump} quick={quick} onToggleQuick={toggleQuick} onFold={fold} selectMode={selectMode} onToggleSelect={toggleSelect}
        helpOpen={helpOpen} onToggleHelp={() => setHelpOpen((open) => !open)} isPhone={isPhone} phone={phone} page={page}
        density={density} onDensity={setDensity} columns={isPhone ? null : <ColumnNames />} />}
      {/* FR-47-03, FR-47-13: Find results and saves are announced. */}
      <Box component="span" role="status" aria-live="polite" sx={SCREEN_READER_ONLY}>
        {find.trim() && !timeline ? tr('{count} match(es)', { count: matchKeys.length }) : ''}
      </Box>
      <Box component="span" role="status" aria-live="polite" sx={SCREEN_READER_ONLY}>{mutations.announcement}</Box>
      {error && <p className="map-error" role="alert">{error}</p>}
      {focus && !timeline && (
        <p className="map-focus-bar">
          <span>
            {focus.kind === 'goal'
              ? tr('Showing one goal: {title}', { title: byId.goal.get(focus.id)?.title ?? '' })
              : tr('Showing one step: {title}', { title: byId.step.get(focus.id)?.title ?? '' })}
          </span>
          <button type="button" className="map-link-button" onClick={() => setFocus(null)}>{tr('Back to the whole dream')}</button>
        </p>
      )}
      {shown.aside && !timeline && (
        <p className="map-focus-bar" role="status">
          <span>{shown.aside === 'hidden' ? tr('This item is hidden. It shows for this visit only.') : tr('The filter is put aside to show this item.')}</span>
          <button type="button" className="map-link-button" onClick={() => shown.endAside()}>{tr('Show the map as before')}</button>
        </p>
      )}
      {isPhone && filtering && !timeline && (
        <p className="map-shown-bar">
          <span>{tr('{count} shown', { count: countShown(tree) })}</span>
          <button type="button" className="map-link-button" onClick={clearFilters}>{tr('Clear')}</button>
        </p>
      )}
      {drawer.drawer}
      {editingDream && (
        <DreamEditDialog token={token} dream={dream} initialStatus={dreamEditStatus} onClose={() => setEditingDream(false)} onSaved={onDataChange} />
      )}
      {breakTask && (
        <BreakDownDialog token={token} task={breakTask} onClose={() => setBreakTask(null)}
          onSaved={() => { setBreakTask(null); void onDataChange(); }} />
      )}
      {(helpTask || helpStep) && (
        <GetHelpWindow token={token} fromTask={helpTask} fromStep={helpStep} defaultOwner={user?.fullName ?? ''}
          onClose={() => { setHelpTask(null); setHelpStep(null); }}
          onChanged={() => void onDataChange()} />
      )}
      {pendingTaskMove && (
        <WhatChangedDialog taskTitle={pendingTaskMove.task.title} onCancel={() => setPendingTaskMove(null)}
          onSubmit={(note) => mutations.leaveBlocked(pendingTaskMove.task.id, pendingTaskMove.status, note).then(() => setPendingTaskMove(null))} />
      )}
      {gapSourceStep && (
        <GapStepDialog token={token} source={{ kind: 'step', step: gapSourceStep }} goals={goals} ownerName={user?.fullName ?? ''}
          onClose={() => setGapSourceStep(null)} onSaved={() => { setGapSourceStep(null); void onDataChange(); }} />
      )}
      <PhoneStatusSheet target={statusSheet?.target ?? null} onClose={() => setStatusSheet(null)}
        onStatus={(status) => {
          const sheet = statusSheet;
          setStatusSheet(null);
          if (sheet && status !== sheet.target.value) changeStatus(sheet.row, status);
        }}
        onBlock={(reason) => {
          const sheet = statusSheet;
          setStatusSheet(null);
          if (sheet) void mutations.blockWithReason(idOf(sheet.row.key), reason);
        }}
        onProgress={(percent) => {
          const sheet = statusSheet;
          setStatusSheet(null);
          if (sheet) void mutations.saveProgress(sheet.row.kind, idOf(sheet.row.key), percent).catch(() => undefined);
        }} />
      {moving && (
        <MoveToDialog item={moving} plan={movePlan} onClose={() => setMoving(null)}
          onPick={(target) => {
            setMoving(null);
            void mutations.moveTo(moving.kind, moving.id, target.id);
          }} />
      )}
      {timeline
        ? timeline.render({ find, onFindChange: setFind, quick, onQuickChange: setQuick, density, onDensityChange: setDensity })
        : treeBelow}
    </div>
  );
}
