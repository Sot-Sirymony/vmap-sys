import type { LucideIcon } from 'lucide-react';
import { useGo } from '../components/in-place/useGo';
import { usePageParams } from '../components/in-place/formLayer';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RecordCode } from '../components/common/RecordCode';
import { Link as RouterLink, Navigate, useParams, } from 'react-router';
import { HelpersIcon } from '../components/common/concept-icons';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Checkbox from '@mui/material/Checkbox';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import {
  archiveHelper, createHelper, getHelper, getHelperSummary, listHelpers, permanentlyDeleteHelper, restoreHelper, suggestHelperReferenceCode, updateHelper,
} from '../api/helperApi';
import { getObstacle } from '../api/obstacleApi';
import { listPartners } from '../api/partnerApi';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { PhoneCard } from '../components/common/PhoneCard';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { EmptyState } from '../components/common/EmptyState';
import { optionsFromLabels } from '../components/common/FilterSelect';
import { SummaryStrip } from '../components/common/SummaryStrip';
import { SUMMARY_ICONS } from '../components/common/summaryIcons';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { Modal } from '../components/common/Modal';
import { ColumnsChooser } from '../components/common/ColumnsChooser';
import { useSupportDrawer } from '../components/support/useSupportDrawer';
import { HelperForm } from '../components/forms/HelperForm';
import { HelperActionDialog, HelperActionSummary, actionIsOpen } from '../components/obstacles/HelperAction';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useListAddress } from '../hooks/useListAddress';
import { useStoredState } from '../hooks/useStoredState';
import { tr } from '../i18n/translate';
import { oneOf } from '../utils/listFilters';
import { runForEach } from '../utils/bulkResult';
import { askServer } from '../utils/formErrors';
import { SectionShell } from '../components/who-can-help/SectionShell';
import type { HelpStatus, Helper, HelperRequest, ObstacleType, Partner } from '../types/vision';
import {
  HELPER_CATEGORIES, HELPER_KIND_LABELS, HELP_STATUS_LABELS, helperCategoryBySlug, helperCategoryFor, type HelperCategory,
} from '../utils/helperCategories';
import { obstacleTypeLabels } from '../utils/enumLabels';

type Editing = { kind: 'new' } | { kind: 'edit'; helper: Helper } | null;

/** V38.9: the helper and obstacle a new task or step is being made for. */
type Acting = { helper: Helper; obstacleId: number; kind: 'TASK' | 'STEP' } | null;

/** V38.4: how the helpers are shown; a table unless the viewer chose the list. */
type HelperView = 'table' | 'list';

/** The narrowing filters above the list, applied in the browser to the loaded helpers. */
type HelperFilters = { search: string; kind: string; helpStatus: string; partner: string };

/**
 * V38.1 (D-38.1-2 to D-38.1-6): every helper on one page, reached from one
 * sidebar link. A filter row (All, then the nine categories with their counts)
 * narrows the list; the choice is kept in the address as ?category= so it can
 * be bookmarked and Back returns to it. Lists each helper with how many open
 * obstacles it is on and how far the help has got; add, edit, archive and open
 * the obstacles a helper is on. V38.3: ?obstacleId= (from the helper count in
 * the obstacle table) lists only that obstacle's helpers, archived ones
 * included, says which obstacle, and offers a way back to every helper.
 * V38.4: a Table (the default) or List view; the choice is kept per browser.
 * V38.11: in both views, helpers can be ticked and archived together; ticked
 * archived ones (with "Show archived") can be restored or deleted together.
 */
/** V80 (FR-80-11): people are listed under People, so the Resources section of "Who can help" lists the rest. */
const PEOPLE_KINDS = new Set(['PERSON', 'ORGANIZATION']);
const RESOURCE_KIND_LABELS = Object.fromEntries(
  Object.entries(HELPER_KIND_LABELS).filter(([kind]) => !PEOPLE_KINDS.has(kind)),
) as Partial<typeof HELPER_KIND_LABELS> as typeof HELPER_KIND_LABELS;

/**
 * V80 (FR-80-11, FR-80-13): embedded is the Resources section of "Who can help", which owns the page title and
 * the one Add button. ?obstacleId= still lists every helper of that obstacle, people included.
 */
export function HelpersPage({ embedded = false }: Readonly<{ embedded?: boolean }> = {}) {
  const [searchParams, setSearchParams] = usePageParams();
  const go = useGo();
  const obstacleId = obstacleIdFrom(searchParams.get('obstacleId'));
  // V109 (FR-109-06): Resources holds no people or organizations, so choices for them are left out. One obstacle's
  // helpers hold people too.
  const resourcesOnly = embedded && !obstacleId;
  const kindLabels = resourcesOnly ? RESOURCE_KIND_LABELS : HELPER_KIND_LABELS;
  const list = useListAddress({
    // D-38.1-5: an unknown category reads as All.
    category: oneOf(HELPER_CATEGORIES.map((item) => item.slug)), kind: oneOf(kindLabels), helpStatus: oneOf(HELP_STATUS_LABELS),
    partner: oneOf(resourcesOnly ? [] : ['linked', 'none']),
  });
  // V38.3: one obstacle's helpers ignore the category.
  const category = obstacleId ? undefined : helperCategoryBySlug(list.filters.category || undefined);
  const [obstacleTitle, setObstacleTitle] = useState<string | null>(null);
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const [helpers, setHelpers] = useState<Helper[] | null>(null);
  const [counts, setCounts] = useState<Record<ObstacleType, number> | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  // V109 (FR-109-04): the people who help with a category that has no resources.
  const [peopleHere, setPeopleHere] = useState(0);
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [open, setOpen] = useState<Helper | null>(null);
  const [deleting, setDeleting] = useState<Helper | null>(null);
  const [acting, setActing] = useState<Acting>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState('');
  const [storedView, setView] = useStoredState<HelperView>('vms.helpers.view', 'table');
  // V98 (FR-98-27): a phone always has the phone cards, so there is nothing to switch.
  const isPhone = useMediaQuery('(max-width:599.95px)');
  const view: HelperView = storedView === 'list' && !isPhone ? 'list' : 'table';
  // V48 (FR-48-15): the extra columns, remembered in this browser.
  const [shownColumns, setShownColumns] = useStoredState<string[]>('vms.helpers.columns', []);
  // V48 (FR-48-04): helpers (and the story's other records) open in the record drawer.
  const drawer = useSupportDrawer({
    onChanged: () => void load(),
  });
  // V48 (FR-48-04): ?edit={id} opens a helper to edit, from the drawer or another page.
  const editParam = searchParams.get('edit');

  // V80 (FR-80-12): "Add" on Who can help, as a resource, opens the helper form.
  useEffect(() => {
    if (searchParams.get('create') !== 'helper') {
      return;
    }
    setEditing({ kind: 'new' });
    const next = new URLSearchParams(searchParams);
    next.delete('create');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const load = useCallback(async () => {
    if (!token) {
      return;
    }
    setError('');
    // The counts are a help, not the page: a failure leaves the filter without them.
    getHelperSummary(token, resourcesOnly ? { includeArchived: showArchived, resourcesOnly } : {})
      .then(setCounts).catch(() => setCounts(null));
    try {
      const page = obstacleId
        ? await listHelpers(token, { obstacleId, includeArchived: true, size: 500 })
        : await listHelpers(token, {
          category: category?.type, includeArchived: showArchived, size: 500, ...(resourcesOnly ? { resourcesOnly } : {}),
        });
      setHelpers(resourcesOnly ? page.content.filter((helper) => !PEOPLE_KINDS.has(helper.kind)) : page.content);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : tr('Unable to load your resources.'));
    }
  }, [token, category, obstacleId, showArchived, resourcesOnly]);

  useEffect(() => {
    setHelpers(null);
    setOpen(null);
    void load();
  }, [load]);

  useEffect(() => {
    setObstacleTitle(null);
    if (token && obstacleId) {
      getObstacle(token, obstacleId).then((obstacle) => setObstacleTitle(obstacle.title)).catch(() => setObstacleTitle(null));
    }
  }, [token, obstacleId]);

  useEffect(() => {
    if (token) {
      listPartners(token, 0, 500).then((page) => setPartners(page.content)).catch(() => setPartners([]));
    }
  }, [token]);

  useEffect(() => {
    if (!token || !editParam) {
      return;
    }
    const id = Number(editParam);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('edit');
      return next;
    }, { replace: true });
    const loaded = helpers?.find((item) => item.id === id);
    (loaded ? Promise.resolve(loaded) : getHelper(token, id))
      .then((helper) => setEditing({ kind: 'edit', helper }))
      .catch(() => setError(tr('That resource could not be opened.')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, editParam]);

  /** D-38.1-6: a new history entry, so Back returns to the last filter. */
  function choose(next: HelperCategory | null) {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.delete('page');
      params.delete('category');
      if (next) params.set('category', next.slug);
      return params;
    });
  }

  async function save(request: HelperRequest, saveNumber: string) {
    if (!token) {
      return;
    }
    const saved = editing?.kind === 'edit'
      ? await updateHelper(token, editing.helper.id, request)
      : await createHelper(token, request, saveNumber);
    setEditing(null);
    // V80 (FR-80-02): a person already among the partners is linked, not added twice.
    showToast(saved.partnerMatched
      ? tr('Linked to {name} in your people.', { name: saved.partnerName ?? saved.name })
      : tr('{name} was saved.', { name: saved.name }));
    if (category && saved.category !== category.type) {
      // A helper saved in another category shows that category, so it doesn't seem to vanish.
      choose(helperCategoryFor(saved.category));
      return;
    }
    await load();
  }

  async function showObstacles(helper: Helper) {
    if (!token) {
      return;
    }
    if (open?.id === helper.id) {
      setOpen(null);
      return;
    }
    try {
      setOpen(await getHelper(token, helper.id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : tr('Unable to load this resource.'));
    }
  }

  const { search, filters: { kind, helpStatus, partner } } = list;
  const shown = useMemo(() => (helpers ? helpers.filter((helper) => matchesFilters(helper, { search, kind, helpStatus, partner })) : null),
    [helpers, search, kind, helpStatus, partner]);
  const narrowed = Boolean(search || kind || helpStatus || partner);

  // V38.11: ticks on helpers no longer listed (another filter, archived out of view) are dropped.
  useEffect(() => {
    setSelectedIds((current) => {
      const listed = new Set((shown ?? []).map((helper) => helper.id));
      const kept = new Set([...current].filter((id) => listed.has(id)));
      return kept.size === current.size ? current : kept;
    });
  }, [shown]);

  function toggleSelected(id: number) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  /** V38.11: one request per ticked helper; V94: any that fail are listed with their reason in the question. */
  async function runMany(ids: number[], action: (id: number) => Promise<void>, done: (count: number) => string) {
    const result = await runForEach(ids, action, tr('Something went wrong. Please try again.'));
    await load();
    if (result.done.length > 0) {
      showToast(done(result.done.length));
    }
    return result;
  }

  const bulkActions = (
    <BulkArchiveAction
      selectedIds={selectedIds}
      onSelectionChange={setSelectedIds}
      items={shown ?? []}
      entityLabel={tr('resources')} singularLabel={tr('resource')}
      onArchive={(ids) => runMany(ids, (id) => archiveHelper(token ?? '', id), (count) => tr('{count} resource(s) archived.', { count }))}
      onRestore={(ids) => runMany(ids, (id) => restoreHelper(token ?? '', id), (count) => tr('{count} resource(s) restored.', { count }))}
      onDeletePermanently={(ids) => runMany(ids, (id) => permanentlyDeleteHelper(token ?? '', id),
        (count) => tr('{count} resource(s) deleted.', { count }))}
    />
  );

  /** V94: a question about one helper; a refusal is thrown for the question to show. */
  async function runAsked(action: () => Promise<void>, done: string) {
    await askServer(action, tr('Something went wrong. Please try again.'), { onGone: () => void load() });
    showToast(done);
    await load();
  }

  async function run(action: () => Promise<void>, done: string) {
    setError('');
    try {
      await action();
      showToast(done);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : tr('Something went wrong. Please try again.'));
    }
  }

  function writeMessage(helper: Helper) {
    go(`/communication?${new URLSearchParams({
      create: 'message', partnerId: String(helper.partnerId), audience: helper.name,
      // V106 (FR-106-26): on one obstacle's helpers, the message is about that obstacle.
      ...(obstacleId ? { obstacleId: String(obstacleId), helperId: String(helper.id) } : {}),
    }).toString()}`);
  }

  function archive(helper: Helper) {
    return runAsked(() => archiveHelper(token ?? '', helper.id), tr('{name} was archived.', { name: helper.name }));
  }

  function restore(helper: Helper) {
    void run(() => restoreHelper(token ?? '', helper.id), tr('{name} was restored.', { name: helper.name }));
  }

  function obstacleList(helper: Helper) {
    if (!open || open.id !== helper.id) {
      return null;
    }
    return (open.obstacles ?? []).length === 0
      ? <Typography variant="body2" color="text.secondary">{tr('Not on any obstacle yet.')}</Typography>
      : (
        <Box component="ul" sx={{ m: 0, pl: 2.5 }} aria-label={tr('Obstacles {name} helps with', { name: helper.name })}>
          {(open.obstacles ?? []).map((obstacle) => (
            <li key={obstacle.obstacleId}>
              <Link component={RouterLink} to={`/obstacles?edit=${obstacle.obstacleId}`}>{obstacle.title}</Link>
              {' · '}{HELP_STATUS_LABELS[obstacle.helpStatus]}
              {obstacle.note ? ` · ${obstacle.note}` : ''}
              {obstacle.action && <div><HelperActionSummary action={obstacle.action} /></div>}
              {/* V42 (D-42-3): the next follow-up once the current action is done. */}
              {!actionIsOpen(obstacle.action) && !helper.archived && (obstacle.status === 'OPEN' || obstacle.status === 'IN_PROGRESS') && (
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
                  <Button variant="secondary" onClick={() => setActing({ helper, obstacleId: obstacle.obstacleId, kind: 'TASK' })}>
                    {tr('Add task')}
                  </Button>
                  <Button variant="secondary" onClick={() => setActing({ helper, obstacleId: obstacle.obstacleId, kind: 'STEP' })}>
                    {tr('Add step')}
                  </Button>
                </Box>
              )}
            </li>
          ))}
        </Box>
      );
  }

  /** The List view: one card per helper, with its obstacles opening underneath. */
  function renderCard(helper: Helper) {
    return (
      <Card key={helper.id} variant="outlined">
        <CardContent sx={{ display: 'grid', gap: 1 }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <Checkbox size="small" checked={selectedIds.has(helper.id)} onChange={() => toggleSelected(helper.id)}
              slotProps={{ input: { 'aria-label': tr('Select {name}', { name: helper.name }) } }} sx={{ ml: -1 }} />
            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600, mr: 'auto' }}>{helper.name}</Typography>
            {!category && <Chip size="small" variant="outlined" label={obstacleTypeLabels[helper.category]} />}
            <Chip size="small" label={HELPER_KIND_LABELS[helper.kind]} />
            {helper.archived && <Chip size="small" variant="outlined" label={tr('Archived')} />}
          </Box>
          <Typography variant="caption" color="text.secondary">
            {tr('Resource ID')}: {helper.code}
            {' · '}{tr('Code')}: {helper.referenceCode || '—'}
            {helper.partnerName ? ` · ${tr('Person: {name}', { name: helper.partnerName })}` : ''}
            {helper.partnerArchived ? ` ${tr('(archived)')}` : ''}
          </Typography>
          {helper.details && <Typography variant="body2">{helper.details}</Typography>}
          {helper.linkUrl && (
            <Link href={helper.linkUrl} target="_blank" rel="noopener noreferrer" variant="body2">{helper.linkUrl}</Link>
          )}
          <Typography variant="body2" aria-label={tr('Help counts for {name}', { name: helper.name })}>
            {tr('{count} open obstacles', { count: helper.openObstacles })}
            {' · '}{HELP_STATUS_LABELS.TO_ASK}: {helper.toAsk}
            {' · '}{HELP_STATUS_LABELS.ASKED}: {helper.asked}
            {' · '}{HELP_STATUS_LABELS.HELPING}: {helper.helping}
            {' · '}{HELP_STATUS_LABELS.DONE}: {helper.done}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => void showObstacles(helper)} aria-expanded={open?.id === helper.id}>
              {open?.id === helper.id ? tr('Hide obstacles') : tr('Show obstacles')}
            </Button>
            {!helper.archived && <Button variant="secondary" onClick={() => setEditing({ kind: 'edit', helper })}>{tr('Edit')}</Button>}
            {helper.partnerId && !helper.archived && (
              <Button variant="secondary" onClick={() => writeMessage(helper)}>{tr('Write a message')}</Button>
            )}
            {helper.archived ? (
              <>
                <Button variant="secondary" onClick={() => restore(helper)}>{tr('Restore')}</Button>
                <Button variant="dangerOutline" onClick={() => setDeleting(helper)}>{tr('Delete permanently')}</Button>
              </>
            ) : (
              <Button variant="secondary" onClick={() => archive(helper)}>{tr('Archive')}</Button>
            )}
          </Box>
          {obstacleList(helper)}
        </CardContent>
      </Card>
    );
  }

  const helpSummary = (helper: Helper) => [
    helper.toAsk > 0 ? tr('{count} to ask', { count: helper.toAsk }) : '',
    helper.asked > 0 ? tr('{count} asked', { count: helper.asked }) : '',
    helper.helping > 0 ? tr('{count} helping', { count: helper.helping }) : '',
    helper.done > 0 ? tr('{count} done', { count: helper.done }) : '',
  ].filter(Boolean).join(' · ') || tr('Not asked yet');

  const renderActions = (helper: Helper) => (
    <RowActionsMenu
      label={tr('Actions for {name}', { name: helper.name })}
      archived={helper.archived}
      extraActions={[
        { label: tr('Show obstacles'), onClick: () => void showObstacles(helper) },
        ...(helper.partnerId ? [{ label: tr('Write a message'), onClick: () => writeMessage(helper) }] : []),
      ]}
      onEdit={() => setEditing({ kind: 'edit', helper })}
      onArchive={() => archive(helper)}
      onRestore={() => restore(helper)}
      onDeletePermanently={() => runAsked(() => permanentlyDeleteHelper(token ?? '', helper.id), tr('{name} was deleted.', { name: helper.name }))}
      confirmDelete={tr('It is removed from every obstacle. The obstacles stay. This cannot be undone.')}
    />
  );

  // V48 (FR-48-15): name, category, kind, partner and help by default; the rest when chosen.
  const allColumns: (DataTableColumn<Helper> & { optional?: boolean })[] = [
    {
      key: 'name',
      label: tr('Name'),
      sortValue: (helper) => helper.name.toLowerCase(),
      render: (helper) => (
        <>
          <button type="button" className="link-button row-title-link" onClick={() => drawer.open('helper', helper.id)}>{helper.name}</button>
          {helper.linkUrl && (
            <Link href={helper.linkUrl} target="_blank" rel="noopener noreferrer" sx={{ ml: 1 }}
              aria-label={tr('Open the link for {name}', { name: helper.name })}>{tr('Link')}</Link>
          )}
        </>
      ),
    },
    ...(category ? [] : [{
      key: 'category',
      // FR-70-07: the obstacle kind's own name, as on Obstacles.
      label: tr('Helps with'),
      sortValue: (helper: Helper) => obstacleTypeLabels[helper.category],
      render: (helper: Helper) => obstacleTypeLabels[helper.category],
    }]),
    { key: 'kind', label: tr('Kind'), sortValue: (helper) => HELPER_KIND_LABELS[helper.kind], render: (helper) => HELPER_KIND_LABELS[helper.kind] },
    {
      key: 'partner',
      label: tr('Person'),
      sortValue: (helper) => helper.partnerName ?? '',
      render: (helper) => (helper.partnerName ? `${helper.partnerName}${helper.partnerArchived ? ` ${tr('(archived)')}` : ''}` : '—'),
    },
    {
      key: 'help',
      label: tr('Help'),
      sortValue: (helper) => helper.helping * 1000 + helper.asked * 10 + helper.toAsk,
      render: (helper) => <span className="help-counts" aria-label={tr('Help counts for {name}', { name: helper.name })}>{helpSummary(helper)}</span>,
    },
    { key: 'code', label: tr('Resource ID'), optional: true, sortValue: (helper) => helper.code, render: (helper) => <RecordCode code={helper.code} /> },
    { key: 'referenceCode', label: tr('Code'), optional: true, sortValue: (helper) => helper.referenceCode ?? '', render: (helper) => helper.referenceCode || '—' },
    {
      key: 'details',
      label: tr('Details'),
      optional: true,
      className: 'helpers-col-details',
      sortValue: (helper) => helper.details ?? '',
      // Long details are cut to two lines so the table fits the screen; the full text shows on hover.
      render: (helper) => (helper.details ? <span className="cell-clamp" title={helper.details}>{helper.details}</span> : '—'),
    },
    {
      key: 'openObstacles',
      label: tr('Open obstacles'),
      optional: true,
      align: 'right',
      sortValue: (helper) => helper.openObstacles,
      render: (helper) => helper.openObstacles,
    },
    { key: 'actions', label: tr('Actions'), render: renderActions },
  ];
  const columns: DataTableColumn<Helper>[] = allColumns
    .filter((column) => !column.optional || shownColumns.includes(column.key))
    .map(({ optional: _optional, ...column }) => column);
  const optionalColumns = allColumns.filter((column) => column.optional).map((column) => ({ key: column.key, label: String(column.label) }));

  const Icon = category?.icon ?? HelpersIcon;
  const withCount = (label: string, count: number | null | undefined) =>
    (count === null || count === undefined ? label : tr('{label} ({count})', { label, count }));
  const all = helpers ?? [];
  // Like the Partners page: a first-run page shows one invitation instead of an empty table.
  // V109 (FR-109-04, FR-109-05): a chosen category without resources keeps the filters in view and says so.
  const emptyCategory = resourcesOnly && category && helpers?.length === 0 ? category : null;
  const showFirstRun = helpers !== null && helpers.length === 0 && !narrowed && !emptyCategory;
  const emptyType = emptyCategory?.type;
  useEffect(() => {
    setPeopleHere(0);
    if (token && emptyType) {
      // The same request as the list the link opens, so the two numbers agree (BR-109-1).
      listPartners(token, 0, 1, false, undefined, undefined, { helpsWith: emptyType })
        .then((page) => setPeopleHere(page.totalElements)).catch(() => setPeopleHere(0));
    }
  }, [token, emptyType]);
  const helpChip = (key: HelpStatus, label: string, icon: LucideIcon, tone?: 'warning' | 'positive') => ({
    key,
    label,
    icon,
    tone,
    count: all.filter((helper) => HELP_STATUS_COUNT[key](helper) > 0).length,
    active: helpStatus === key,
    onClick: () => list.toggleFilter('helpStatus', key),
  });

  return (
    <SectionShell
      embedded={embedded}
      title={tr('Resources')}
      subtitle={category ? category.hint : tr('The people and resources that can help you get past your obstacles.')}
      actions={<Button onClick={() => setEditing({ kind: 'new' })}>{tr('Add resource')}</Button>}
    >
      {obstacleId && (
        <Alert severity="info" role="status" action={
          <Button variant="secondary" onClick={() => setSearchParams({})}>{tr('Show all resources')}</Button>
        }>
          {tr('Showing who can help with this obstacle: {title}', { title: obstacleTitle ?? `#${obstacleId}` })}
        </Alert>
      )}
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}
      {!helpers && !error && <Loading variant="table" />}
      <SummaryStrip
        chips={[
          { key: 'total', icon: HelpersIcon, label: all.length === 1 ? 'Resource' : 'Resources', count: all.length },
          helpChip('TO_ASK', 'To ask', SUMMARY_ICONS.toAsk, 'warning'),
          helpChip('ASKED', 'Asked', SUMMARY_ICONS.asked),
          helpChip('HELPING', 'Helping', SUMMARY_ICONS.helping, 'positive'),
          helpChip('DONE', 'Done', SUMMARY_ICONS.completed, 'positive'),
        ]}
      />
      {/* FR-70-06: search in view; the other filters behind "Filters". */}
      <ListToolbar list={list} entityLabel="helpers" results={shown?.length} emptyList={showFirstRun}
        archived={obstacleId ? undefined : { shown: showArchived, toggle: () => setShowArchived((current) => !current) }}
        filters={[
          // D-38.1-3: the nine categories with their counts.
          { key: 'category', label: tr('Helps with'), kind: 'choice', linkOnly: Boolean(obstacleId), onChange: (slug) => choose(helperCategoryBySlug(slug || undefined)),
            options: HELPER_CATEGORIES.map((item) => ({ value: item.slug, label: withCount(obstacleTypeLabels[item.type], counts?.[item.type]) })) },
          { key: 'kind', label: tr('Kind'), kind: 'choice', options: optionsFromLabels(kindLabels) },
          { key: 'helpStatus', label: tr('Help status'), kind: 'choice', options: optionsFromLabels(HELP_STATUS_LABELS) },
          ...(resourcesOnly ? [] : [{
            key: 'partner' as const, label: tr('Person'), kind: 'choice' as const,
            options: [{ value: 'linked', label: tr('Linked to a person') }, { value: 'none', label: tr('No person') }],
          }]),
        ]}
        view={!isPhone && (
          <>
            <ToggleButtonGroup className="view-toggle" value={view} exclusive size="small" aria-label={tr('Resource view')}
              onChange={(_event, next: HelperView | null) => { if (next) { setView(next); } }}>
              <ToggleButton value="table">{tr('Table')}</ToggleButton>
              <ToggleButton value="list">{tr('List')}</ToggleButton>
            </ToggleButtonGroup>
            {view === 'table' && <ColumnsChooser options={optionalColumns} shown={shownColumns} onChange={setShownColumns} />}
          </>
        )}
      />
      {showFirstRun && (
        <EmptyState
          headline={obstacleId ? tr('Nobody and nothing is linked to this obstacle yet.') : tr('No resources yet')}
          icon={Icon}
          action={(
            <Button variant="secondary" onClick={() => setEditing({ kind: 'new' })}>
              {tr('Add your first resource')}
            </Button>
          )}
        >
          {tr('No resources here yet. Add one, or add them from an obstacle.')}
        </EmptyState>
      )}
      {emptyCategory && (
        <EmptyState
          headline={tr('No resources for {kind} yet.', { kind: obstacleTypeLabels[emptyCategory.type] })}
          icon={Icon}
          action={<Button variant="secondary" onClick={() => setEditing({ kind: 'new' })}>{tr('Add resource')}</Button>}
        >
          {peopleHere > 0 && (
            <Link component={RouterLink} to={`/partners?helpsWith=${emptyCategory.type}`}>
              {peopleHere === 1 ? tr('1 person helps with this') : tr('{count} people help with this', { count: peopleHere })}
            </Link>
          )}
        </EmptyState>
      )}
      {showFirstRun && !category && !obstacleId && <ShowArchivedToggle checked={showArchived} onToggle={() => setShowArchived((current) => !current)} />}
      {!showFirstRun && !emptyCategory && shown && view === 'list' && shown.length === 0 && (
        <EmptyState>{tr('No resources match these filters.')}</EmptyState>
      )}
      {!showFirstRun && !emptyCategory && shown && view === 'list' && selectedIds.size > 0 && (
        <Box role="toolbar" aria-label={tr('Selected resources')}
          sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap', position: 'sticky', top: 0, zIndex: 1, py: 1, bgcolor: 'background.default' }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('{count} selected', { count: selectedIds.size })}</Typography>
          {bulkActions}
          <Button variant="secondary" onClick={() => setSelectedIds(new Set())}>{tr('Clear selection')}</Button>
        </Box>
      )}
      {!showFirstRun && !emptyCategory && shown && view === 'list' && <Stack spacing={2}>{shown.map(renderCard)}</Stack>}
      {!showFirstRun && !emptyCategory && shown && view === 'table' && (
        <Card className="helpers-table">
          <CardContent>
            <DataTable rows={shown} columns={columns}
              emptyMessage={narrowed ? tr('No resources match these filters.') : tr('No resources here yet. Add one, or add them from an obstacle.')}
              rowClassName={(helper) => (helper.archived ? 'row-archived' : '')}
              // V48 (FR-48-18): a card per helper on a phone.
              mobileCard={(helper) => (
                // V98 (FR-98-27): the phone card of V86.
                <PhoneCard title={helper.name} onOpen={() => drawer.open('helper', helper.id)} menu={renderActions(helper)}
                  meta={HELPER_KIND_LABELS[helper.kind]}
                  path={[obstacleTypeLabels[helper.category], helper.partnerName].filter(Boolean).join(' · ')}>
                  <p className="phone-card-meta">{helpSummary(helper)}</p>
                </PhoneCard>
              )}
              defaultSortKey="name" storageKey="vms.helpers.table" address={list.table}
              selection={{ selectedIds, onChange: setSelectedIds, rowLabel: (helper) => helper.name, actions: bulkActions }} />
          </CardContent>
        </Card>
      )}

      {drawer.drawer}
      {acting && token && (
        <HelperActionDialog token={token} obstacleId={acting.obstacleId}
          helper={{ helperId: acting.helper.id, name: acting.helper.name, kind: acting.helper.kind }} kind={acting.kind}
          defaultOwner={user?.fullName ?? ''} partnerLinked={Boolean(acting.helper.partnerId)} onClose={() => setActing(null)}
          onCreated={() => {
            const helperId = acting.helper.id;
            setActing(null);
            showToast(tr('The action was added.'));
            void getHelper(token, helperId).then(setOpen).catch(() => undefined);
            void load();
          }} />
      )}
      {view === 'table' && open && (
        <Modal title={tr('Obstacles {name} helps with', { name: open.name })} onClose={() => setOpen(null)}>
          {obstacleList(open)}
        </Modal>
      )}
      {editing && (
        <Modal title={editing.kind === 'edit' ? tr('Edit resource') : tr('Add resource')} onClose={() => setEditing(null)}>
          <HelperForm helper={editing.kind === 'edit' ? editing.helper : null} category={category?.type ?? HELPER_CATEGORIES[0].type} partners={partners}
            onSuggestCode={token ? async (kind, details) => (await suggestHelperReferenceCode(token, kind, details)).referenceCode : undefined}
            onSave={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title={tr('Delete {name} permanently?', { name: deleting.name })}
          message={tr('It is removed from every obstacle. The obstacles stay. This cannot be undone.')}
          confirmLabel={tr('Delete permanently')}
          danger
          onClose={() => setDeleting(null)}
          busyLabel={tr('Deleting...')}
          onConfirm={() => runAsked(() => permanentlyDeleteHelper(token ?? '', deleting.id), tr('{name} was deleted.', { name: deleting.name }))}
        />
      )}
    </SectionShell>
  );
}

const HELP_STATUS_COUNT: Record<HelpStatus, (helper: Helper) => number> = {
  TO_ASK: (helper) => helper.toAsk,
  ASKED: (helper) => helper.asked,
  HELPING: (helper) => helper.helping,
  CANNOT_HELP: (helper) => helper.cannotHelp ?? 0,
  DONE: (helper) => helper.done,
};

/** Whether a helper passes every filter that is set; an empty filter lets everything through. */
function matchesFilters(helper: Helper, filters: HelperFilters): boolean {
  const term = filters.search.trim().toLowerCase();
  if (term) {
    const text = [helper.name, helper.code, helper.referenceCode, helper.details, helper.partnerName]
      .filter(Boolean).join(' ').toLowerCase();
    if (!text.includes(term)) {
      return false;
    }
  }
  if (filters.kind && helper.kind !== filters.kind) {
    return false;
  }
  if (filters.helpStatus && !(HELP_STATUS_COUNT[filters.helpStatus as HelpStatus]?.(helper) > 0)) {
    return false;
  }
  if (filters.partner === 'linked' && !helper.partnerId) {
    return false;
  }
  return !(filters.partner === 'none' && helper.partnerId);
}

/** V38.3: a positive whole number from ?obstacleId=, else null (anything else reads as no filter). */
function obstacleIdFrom(value: string | null): number | null {
  if (!value || !/^\d{1,15}$/.test(value)) {
    return null;
  }
  const id = Number(value);
  return id > 0 ? id : null;
}

/** V38.1 (D-38.1-5): the V38.0 address /helpers/{category} opens the one page with that category chosen. */
export function HelpersCategoryRedirect() {
  const { category } = useParams();
  return <Navigate to={category ? `/helpers?category=${encodeURIComponent(category)}` : '/helpers'} replace />;
}
