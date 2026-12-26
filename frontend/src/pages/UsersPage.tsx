import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { createAdminUser, listAdminUsers } from '../api/adminUsersApi';
import { listCohorts } from '../api/cohortApi';
import { listRoles } from '../api/rolesApi';
import { AddUserDialog, type CohortOption } from '../components/admin/UserDialogs';
import { UserDetailPanel, giveableRoles } from '../components/admin/UserDetailPanel';
import { Button } from '../components/common/Button';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { StepUpMailWarning } from '../components/step-up/StepUpMailWarning';
import { useStepUp } from '../components/step-up/useStepUp';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useListAddress } from '../hooks/useListAddress';
import { adminDate } from '../utils/adminDate';
import { idOf, isText, oneOf } from '../utils/listFilters';
import { tr } from '../i18n/translate';
import type { AdminUserFilter, AdminUserPage, AdminUserSummary, RoleInfo } from '../types/admin';
import { can } from '../utils/permissions';
import { PageSection } from './PageSection';

const PAGE_SIZES = [10, 25, 50, 100];
const SORTS = ['joined', 'name', 'lastSignIn'] as const;

const shortDate = (iso?: string | null) => (iso ? adminDate(iso) : '—');

function twoFactorLabel(user: AdminUserSummary) {
  if (user.twoFactor === 'ON') return tr('On');
  if (user.twoFactor === 'DUE') return tr('Due by {date}', { date: shortDate(user.twoFactorDueAt) });
  return tr('Off');
}

/**
 * V23 (BRD 23.0.0, UM-FR-17, UM-FR-18, UM-FR-22): every account, searchable and
 * filtered, with a detail panel for the actions the viewer may take.
 */
export function UsersPage() {
  const { token, user: viewer } = useAuth();
  const { showToast } = useToast();
  const stepUp = useStepUp(token);
  const location = useLocation();
  const navigate = useNavigate();
  const [cohorts, setCohorts] = useState<CohortOption[] | null>(null);
  // FR-104-35: filters and page stand in the address; the words searched for do not (BR-104-4).
  const list = useListAddress({
    role: isText, status: oneOf(['ACTIVE', 'DISABLED']), twoFactor: oneOf(['ON', 'DUE', 'OFF']),
    cohort: idOf(cohorts ?? []), order: oneOf([...SORTS]),
  }, { privateSearch: true });
  const { role, status, twoFactor, cohort, order } = list.filters;
  const query = list.settledSearch;
  const filter = useMemo<AdminUserFilter>(() => ({
    sort: (order || 'joined') as AdminUserFilter['sort'],
    ...(role ? { role } : {}), ...(status ? { status } : {}), ...(twoFactor ? { twoFactor } : {}), ...(cohort ? { cohortId: Number(cohort) } : {}),
  }), [role, status, twoFactor, cohort, order]);
  const page = list.table.page;
  const [size, setSize] = useState(25);
  const [result, setResult] = useState<AdminUserPage | null>(null);
  const [roles, setRoles] = useState<RoleInfo[]>([]);
  const [coaches, setCoaches] = useState<AdminUserSummary[]>([]);
  // FR-104-34: the open panel has an address with the number of the account, so Back and reload keep it.
  const accountParam = new URLSearchParams(location.search).get('account') ?? '';
  const selected = /^\d+$/.test(accountParam) ? Number(accountParam) : null;

  function openAccount(id: number) {
    const params = new URLSearchParams(location.search);
    params.set('account', String(id));
    void navigate({ search: `?${params.toString()}` }, { state: { ...(location.state as object | null), panel: true } });
  }

  function closeAccount() {
    if ((location.state as { panel?: boolean } | null)?.panel) {
      void navigate(-1);
      return;
    }
    const params = new URLSearchParams(location.search);
    params.delete('account');
    void navigate({ search: params.toString() }, { replace: true, state: location.state });
  }
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      setResult(await listAdminUsers(token, { ...filter, q: query }, page, size));
    } catch (caught) {
      setError(caught instanceof Error ? tr(caught.message) : tr('Could not load the accounts.'));
    } finally {
      setLoading(false);
    }
  }, [token, filter, query, page, size]);

  useEffect(() => {
    void load();
  }, [load]);

  // Roles name the filter and the dialogs; cohorts only for someone who manages them.
  useEffect(() => {
    if (!token) return;
    listRoles(token).then(setRoles).catch(() => setRoles([]));
    if (can(viewer, 'MANAGE_COHORTS')) {
      listCohorts(token)
        .then((list) => setCohorts(list.filter((cohort) => !cohort.archived).map(({ id, name }) => ({ id, name }))))
        .catch(() => setCohorts(null));
    }
  }, [token, viewer]);

  // Possible new coaches for a cohort handover: active accounts whose role can coach.
  useEffect(() => {
    if (!token || !can(viewer, 'MANAGE_USERS') || roles.length === 0) return;
    const coaching = new Set(roles.filter((role) => role.permissions.includes('COACH_COHORTS')).map((role) => role.key));
    listAdminUsers(token, { status: 'ACTIVE', sort: 'name' }, 0, 100)
      .then((list) => setCoaches(list.users.content.filter((item) => coaching.has(item.role))))
      .catch(() => setCoaches([]));
  }, [token, viewer, roles]);

  const roleName = (key: string) => tr(roles.find((role) => role.key === key)?.name ?? key);

  const columns: DataTableColumn<AdminUserSummary>[] = [
    { key: 'name', label: tr('Name'), render: (item) => (
      <Link component="button" type="button" underline="hover" color="inherit" sx={{ fontWeight: 500, textAlign: 'left', minHeight: { xs: 44, sm: 0 } }}
        onClick={() => openAccount(item.id)}>
        {item.fullName}
      </Link>
    ) },
    { key: 'email', label: tr('Email'), render: (item) => <Box component="span" sx={{ overflowWrap: 'anywhere' }}>{item.email}</Box> },
    { key: 'role', label: tr('Role'), render: (item) => tr(item.roleName) },
    { key: 'status', label: tr('Status'), render: (item) => (
      <Chip size="small" color={item.status === 'ACTIVE' ? 'success' : 'warning'} label={item.status === 'ACTIVE' ? tr('Active') : tr('Blocked')} />
    ) },
    { key: 'cohort', label: tr('Cohort'), render: (item) => item.cohortName ?? '—' },
    { key: 'twoFactor', label: tr('Two-step sign-in'), render: twoFactorLabel },
    { key: 'joined', label: tr('Joined'), render: (item) => shortDate(item.joinedAt) },
    { key: 'lastSignIn', label: tr('Last sign-in'), render: (item) => (item.lastSignInAt ? shortDate(item.lastSignInAt) : tr('Never')) },
  ];

  return (
    <PageSection title={tr('Users')} subtitle={tr('Every account. Account details only: nobody here sees what people wrote in their plans.')}
      actions={can(viewer, 'MANAGE_USERS') ? <Button onClick={() => setAdding(true)} disabled={roles.length === 0}>{tr('Add user')}</Button> : undefined}>
      <StepUpMailWarning token={token} />
      <Stack spacing={2}>
        {result && (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <Chip label={tr('{count} accounts', { count: result.totalAccounts })} />
            <Chip variant="outlined" label={tr('{count} active', { count: result.activeAccounts })} />
            <Chip variant="outlined" label={tr('{count} blocked', { count: result.blockedAccounts })} />
            {Object.entries(result.countsByRole).map(([key, count]) => (
              <Chip key={key} variant="outlined" label={`${roleName(key)}: ${count}`} />
            ))}
          </Stack>
        )}

        <ListToolbar list={list} entityLabel="accounts" results={result?.users.totalElements} filters={[
          { key: 'role', kind: 'choice', label: tr('Role'), options: roles.map((item) => ({ value: item.key, label: tr(item.name) })) },
          { key: 'status', kind: 'choice', label: tr('Status'), options: [{ value: 'ACTIVE', label: tr('Active') }, { value: 'DISABLED', label: tr('Blocked') }] },
          { key: 'twoFactor', kind: 'choice', label: tr('Two-step sign-in'),
            options: [{ value: 'ON', label: tr('On') }, { value: 'DUE', label: tr('Due') }, { value: 'OFF', label: tr('Off') }] },
          ...(cohorts && cohorts.length > 0
            ? [{ key: 'cohort' as const, kind: 'choice' as const, label: tr('Cohort'), options: cohorts.map((item) => ({ value: String(item.id), label: item.name })) }]
            : []),
          { key: 'order', kind: 'choice', label: tr('Sort'),
            options: [{ value: 'joined', label: tr('Newest first') }, { value: 'name', label: tr('Name') }, { value: 'lastSignIn', label: tr('Last sign-in') }] },
        ]} />

        {error && <ErrorMessage message={error} tryAgain onRetry={() => void load()} />}
        {loading && !result ? <Loading variant="table" /> : !error && result && (
          <Card>
            <CardContent>
              <DataTable
                rows={result.users.content}
                columns={columns}
                emptyMessage={tr('No accounts match these filters.')}
                rowsPerPageOptions={PAGE_SIZES}
                serverPaging={{
                  page, rowsPerPage: size, totalRows: result.users.totalElements,
                  onPageChange: list.table.onPage,
                  onRowsPerPageChange: (next) => { setSize(next); list.table.onPage(0); },
                  onSortChange: () => undefined,
                }}
              />
            </CardContent>
          </Card>
        )}
        {result && (
          <Typography variant="caption" color="text.secondary">
            {tr('Select an account to see its details and actions.')}
          </Typography>
        )}
      </Stack>

      {adding && token && (
        <AddUserDialog roles={giveableRoles(viewer, roles)} cohorts={cohorts} onClose={() => setAdding(false)}
          onSave={async (input) => {
            const created = await stepUp.protect('ADMIN_ROLE_CHANGE', (code) => createAdminUser(token, input, code));
            setAdding(false);
            showToast(tr('Invitation sent to {email}.', { email: created.account.email }));
            await load();
            openAccount(created.account.id);
          }} />
      )}
      {selected !== null && token && (
        <UserDetailPanel token={token} userId={selected} viewer={viewer} roles={roles} cohorts={cohorts} coaches={coaches}
          onClose={closeAccount}
          onChanged={() => void load()} />
      )}
      {stepUp.dialog}
    </PageSection>
  );
}
