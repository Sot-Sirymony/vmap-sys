import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import { getTwoFactorReport, removeBiometricDevicesOf, resetTwoFactor, type TwoFactorReportRow } from '../api/twoFactorApi';
import { ReasonDialog } from '../components/admin/UserDialogs';
import { Button } from '../components/common/Button';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { useStepUp } from '../components/step-up/useStepUp';
import { useAuth } from '../context/AuthContext';
import { useListAddress } from '../hooks/useListAddress';
import { tr } from '../i18n/translate';
import { adminDate } from '../utils/adminDate';
import { isText, oneOf } from '../utils/listFilters';
import { PageSection } from './PageSection';

type Row = TwoFactorReportRow & { id: number };
type Asked = { kind: 'reset' | 'devices'; row: Row };

const stateOf = (row: TwoFactorReportRow) => (row.enabled ? 'ON' : row.overdue ? 'OVERDUE' : 'OFF');

/** The built-in roles by name (FR-104-39); a role made in Roles is shown as its key. */
const ROLE_NAMES: Record<string, string> = { ADMIN: 'Admin', COACH: 'Coach', USER: 'Participant' };
const roleText = (role: string) => tr(ROLE_NAMES[role] ?? role);

/**
 * V21 (TF-FR-28, TF-FR-36, D-21-5): admins see who has two-step sign-in, and
 * can reset it for someone who lost their device and their recovery codes,
 * after checking it is really them outside the app.
 */
export function TwoFactorAdminPage() {
  const { token, user } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [asked, setAsked] = useState<Asked | null>(null);
  const stepUp = useStepUp(token);
  // FR-104-35: filters, sorting and page stand in the address; the name searched for does not (BR-104-4).
  const list = useListAddress({ role: isText, state: oneOf(['ON', 'OFF', 'OVERDUE']) }, { privateSearch: true });

  const load = useCallback(() => {
    setError('');
    getTwoFactorReport(token)
      .then((found) => setRows(found.map((row) => ({ ...row, id: row.userId }))))
      .catch((caught: unknown) => setError(caught instanceof Error ? tr(caught.message) : tr('Unable to load the report.')));
  }, [token]);

  useEffect(load, [load]);

  async function save(reason: string) {
    if (!asked) return;
    const { kind, row } = asked;
    setDone('');
    if (kind === 'reset') {
      await stepUp.protect('ADMIN_TWO_FACTOR_RESET', (code) => resetTwoFactor(token, row.userId, reason, code));
      // FR-104-33: only what the server did is said.
      setDone(tr('Two-step sign-in was reset for {name}. They were signed out everywhere.', { name: row.fullName }));
    } else {
      // V91 (FR-91-37): removes every fingerprint or face device of the person.
      await stepUp.protect('ADMIN_BIOMETRIC_REMOVE', (code) => removeBiometricDevicesOf(token, row.userId, reason, code));
      setDone(tr('The fingerprint or face devices of {name} were removed. They were signed out everywhere.', { name: row.fullName }));
    }
    setAsked(null);
    load();
  }

  function state(row: Row) {
    if (row.enabled) return row.method === 'EMAIL' ? tr('On (email code)') : tr('On (authenticator app)');
    if (row.overdue) return tr('Off, overdue');
    return row.dueAt ? tr('Off, due {date}', { date: adminDate(row.dueAt) }) : tr('Off');
  }

  // V91 (FR-91-36): only when the server reports devices.
  const showDevices = (rows ?? []).some((row) => row.biometricDevices !== undefined);
  const words = list.search.trim().toLocaleLowerCase();
  const shown = (rows ?? []).filter((row) =>
    (!words || `${row.fullName} ${row.email}`.toLocaleLowerCase().includes(words))
    && (!list.filters.role || row.role === list.filters.role)
    && (!list.filters.state || stateOf(row) === list.filters.state));

  const columns: DataTableColumn<Row>[] = [
    { key: 'name', label: tr('Name'), sortValue: (row) => row.fullName, render: (row) => (
      <Box sx={{ overflowWrap: 'anywhere' }}>{row.fullName}<Typography variant="caption" sx={{ display: 'block' }}>{row.email}</Typography></Box>
    ) },
    { key: 'role', label: tr('Role'), sortValue: (row) => row.role, render: (row) => roleText(row.role) },
    { key: 'state', label: tr('Two-step sign-in'), sortValue: stateOf, render: state },
    ...(showDevices ? [{ key: 'devices', label: tr('Biometric devices'), sortValue: (row: Row) => row.biometricDevices ?? 0,
      render: (row: Row) => row.biometricDevices ?? 0 }] : []),
    { key: 'actions', label: tr('Action'), render: (row) => (row.userId === user?.id ? null : (
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'flex-end', '& button': { minHeight: { xs: 44, sm: 0 } } }}>
        {row.enabled && (
          <Button variant="secondary" onClick={() => setAsked({ kind: 'reset', row })}
            aria-label={tr('Reset two-step sign-in for {name}', { name: row.fullName })}>{tr('Reset')}</Button>
        )}
        {Boolean(row.biometricDevices) && (
          <Button variant="secondary" onClick={() => setAsked({ kind: 'devices', row })}
            aria-label={tr('Remove the fingerprint or face devices of {name}', { name: row.fullName })}>{tr('Remove devices')}</Button>
        )}
      </Box>
    )) },
  ];

  const roles = [...new Set((rows ?? []).map((row) => row.role))];

  return (
    <PageSection title={tr('Two-step sign-in')} subtitle={tr('Who uses it, and resetting it after a lost device')}>
      {error && <ErrorMessage message={error} tryAgain onRetry={load} />}
      {done && <Alert severity="success">{done}</Alert>}
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {tr('Reset only after confirming the person outside the app, for example by calling a number you already have.')}
      </Typography>
      {!rows && !error && <Loading variant="table" />}
      {rows && (
        <>
          <ListToolbar list={list} entityLabel="accounts" results={shown.length} filters={[
            { key: 'role', kind: 'choice', label: tr('Role'), options: roles.map((role) => ({ value: role, label: roleText(role) })) },
            { key: 'state', kind: 'choice', label: tr('Two-step sign-in'),
              options: [{ value: 'ON', label: tr('On') }, { value: 'OVERDUE', label: tr('Off, overdue') }, { value: 'OFF', label: tr('Off') }] },
          ]} />
          <Card>
            <CardContent>
              <DataTable rows={shown} columns={columns} address={list.table} emptyMessage={tr('No accounts match these filters.')}
                defaultSortKey="name" defaultRowsPerPage={25} />
            </CardContent>
          </Card>
        </>
      )}
      {asked && (
        <ReasonDialog danger onClose={() => setAsked(null)} onSave={save}
          title={asked.kind === 'reset'
            ? tr('Reset two-step sign-in for {name}', { name: asked.row.fullName })
            : tr('Remove the fingerprint or face devices of {name}', { name: asked.row.fullName })}
          text={asked.kind === 'reset'
            ? tr('The person is signed out everywhere, signs in with their password only, and must set up two-step sign-in again. Say how you checked it is them.')
            : tr('The person is signed out everywhere and must add a fingerprint or face device again.')}
          actionLabel={asked.kind === 'reset' ? tr('Reset') : tr('Remove')} />
      )}
      {stepUp.dialog}
    </PageSection>
  );
}
