import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { deleteAccount, exportAccountData, exportAccountFile } from '../api/accountApi';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { AiConsentCard } from '../components/common/AiConsentCard';
import { PlanBatchesCard } from '../components/ai/assistant/batch/PlanBatchesCard';
import { AssistantPermissionsCard } from '../components/ai/assistant/AssistantPermissionsCard';
import { CohortCard } from '../components/common/CohortCard';
import { ConnectedAppsCard } from '../components/common/ConnectedAppsCard';
import { PlanHoursCard } from '../components/common/PlanHoursCard';
import { ReminderSettingsCard } from '../components/common/ReminderSettingsCard';
import { SignInMethodsCard } from '../components/common/SignInMethodsCard';
import { MyRoleCard, roleLabel } from '../components/common/MyRoleCard';
import { isStepUpCancelled, useStepUp } from '../components/step-up/useStepUp';
import { useAuth } from '../context/AuthContext';
import { useScrollToSection } from '../hooks/useScrollToSection';
import { useSignInMethods } from '../hooks/useSignInMethods';
import { localDateIso } from '../utils/localDate';
import { saveBlob } from '../utils/saveBlob';
import { useI18n, type Language } from '../i18n/I18nContext';
import { PageSection } from './PageSection';
import { SettingsTopics, type SettingsTopic } from '../components/settings/SettingsTopics';
import { useTopicDirty } from '../components/settings/topicDirty';
import { useAccountPresent } from '../hooks/useAccountPresent';
import { can } from '../utils/permissions';

const DELETE_WORD = 'DELETE';

/** V20 SV-FR-35: any case, spaces around it ignored (phones type "Delete" or add a space). */
export function isDeleteWord(value: string) {
  return value.trim().toUpperCase() === DELETE_WORD;
}

/** FR-77 and NFR-09: reminders, taking your data with you, and leaving. */
export function AccountSettingsPage() {
  const { t, language, setLanguage } = useI18n();
  const { token, logout, user } = useAuth();
  const navigate = useNavigate();
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);
  const stepUp = useStepUp(token);
  useScrollToSection('assistant-batches');
  const { methods } = useSignInMethods(token);
  const present = useAccountPresent(token);

  async function handleExport(kind: 'json' | 'csv' | 'pdf' = 'json') {
    if (!token) {
      return;
    }
    setExporting(true);
    setExportError('');
    try {
      // V20 SV-FR-03: everything at once, so "Verify it's you" first. V66 (GS-FR-33): also as CSV files or a PDF.
      const extension = kind === 'csv' ? 'zip' : kind;
      saveBlob(await stepUp.protect('EXPORT_DATA', (code) => (kind === 'json' ? exportAccountData(token, code) : exportAccountFile(token, kind, code))),
        `vision-mapping-data-${localDateIso()}.${extension}`);
    } catch (error) {
      if (isStepUpCancelled(error)) return;
      setExportError(error instanceof Error ? t(error.message) : t('Unable to export your data.'));
    } finally {
      setExporting(false);
    }
  }

  const google = methods?.linkedAccounts.some((account) => account.provider === 'GOOGLE');
  const ways = [methods?.passwordSet !== false && t('Password'), google && 'Google'].filter(Boolean).join(', ');
  const role = user ? roleLabel(user.role) : undefined;

  const topics: SettingsTopic[] = [
    {
      id: 'language', label: t('Language'), present: language === 'km' ? 'ខ្មែរ' : 'English',
      content: (
        <Card>
          <CardHeader title={t('Language')} subheader={t('Choose the language for this device. The page reloads to apply it.')} />
          <CardContent>
            <ToggleButtonGroup
              exclusive
              size="small"
              aria-label={t('Language')}
              value={language}
              onChange={(_event, next: Language | null) => {
                if (next) {
                  setLanguage(next);
                }
              }}
            >
              <ToggleButton value="en" lang="en">English</ToggleButton>
              <ToggleButton value="km" lang="km">ខ្មែរ</ToggleButton>
            </ToggleButtonGroup>
            {can(user, 'MANAGE_INTERFACE_TEXT') && (
              <Box sx={{ mt: 2 }}>
                <Button variant="secondary" onClick={() => navigate('/settings/interface-text')}>{t('Edit interface text')}</Button>
              </Box>
            )}
          </CardContent>
        </Card>
      ),
    },
    {
      id: 'reminders', label: t('Reminders'), present: present.reminders,
      content: <ReminderSettingsCard token={token} />,
    },
    {
      id: 'time', label: t('Time for your plans'), present: present.hours,
      content: <PlanHoursCard token={token} />,
    },
    {
      id: 'role', label: t('Role and cohort'), present: role,
      content: (
        <Stack spacing={2}>
          <MyRoleCard user={user} />
          <CohortCard token={token} />
        </Stack>
      ),
    },
    {
      id: 'assistant', label: t('AI and connected apps'), present: present.ai,
      content: (
        <Stack spacing={2}>
          <AiConsentCard token={token} />
          <AssistantPermissionsCard token={token} />
          <PlanBatchesCard token={token} />
          <ConnectedAppsCard token={token} />
        </Stack>
      ),
    },
    {
      id: 'signin', label: t('Sign-in'), present: methods ? ways : undefined,
      content: (
        <Stack spacing={2}>
          <SignInMethodsCard methods={methods} />
          <Card>
            <CardContent>
              <Typography variant="body2" sx={{ mb: 1.5 }}>{t('Your password, two-step sign-in and devices are on the Security page.')}</Typography>
              <Button variant="secondary" onClick={() => navigate('/settings/security')}>{t('Open Security')}</Button>
            </CardContent>
          </Card>
        </Stack>
      ),
    },
    {
      id: 'data', label: t('Your data'), present: t('Export'),
      content: (
        <Card>
          <CardHeader title={t('Export your data')} subheader={t('Download everything in your account as one JSON file, including archived records.')} />
          <CardContent>
            <Stack spacing={1}>
              {exportError && <Alert severity="error">{exportError}</Alert>}
              <Box>
                <Button variant="secondary" disabled={exporting} onClick={() => void handleExport()}>
                  {exporting ? t('Preparing…') : t('Download my data')}
                </Button>
              </Box>
              <Stack direction="row" spacing={1}>
                <Button variant="text" disabled={exporting} onClick={() => void handleExport('csv')}>{t('As CSV files (zip)')}</Button>
                <Button variant="text" disabled={exporting} onClick={() => void handleExport('pdf')}>{t('As a PDF')}</Button>
              </Stack>
              <Typography variant="caption" color="text.secondary">{t("We'll email you a code to confirm it's you.")}</Typography>
            </Stack>
          </CardContent>
        </Card>
      ),
    },
    {
      id: 'delete', label: t('Delete your account'),
      content: <DeleteAccountCard token={token} needsPassword={methods?.passwordSet !== false} stepUp={stepUp} onDeleted={logout} />,
    },
  ];

  return (
    <PageSection title={t('Account')} subtitle={t('Reminders, your data, and your account')}>
      <SettingsTopics label={t('Account settings')} topics={topics} aliases={{ 'assistant-batches': 'assistant' }} />
      {stepUp.dialog}
    </PageSection>
  );
}

type DeleteAccountCardProps = Readonly<{
  token: string | null;
  needsPassword: boolean;
  stepUp: ReturnType<typeof useStepUp>;
  onDeleted: () => void;
}>;

/** V14 (GA-FR-32, D-14-3): an account created with Google has no password; the fresh email code is enough. */
function DeleteAccountCard({ token, needsPassword, stepUp, onDeleted }: DeleteAccountCardProps) {
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const [confirmWord, setConfirmWord] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  useTopicDirty(Boolean(password || confirmWord));

  async function handleDelete(event: FormEvent) {
    event.preventDefault();
    if (!token || !isDeleteWord(confirmWord) || (needsPassword && !password)) {
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      // V20 SV-FR-02: always a fresh code, even right after another verification.
      await stepUp.protect('DELETE_ACCOUNT', (code) => deleteAccount(token, needsPassword ? password : '', code));
      onDeleted();
    } catch (error) {
      if (isStepUpCancelled(error)) {
        setDeleting(false);
        return;
      }
      setDeleteError(error instanceof Error ? error.message : t('Unable to delete your account.'));
      setDeleting(false);
    }
  }

  return (
    <Card>
      <CardHeader title={t('Delete your account')} subheader={t('This permanently erases your account and all your data. It cannot be undone, so export your data first.')} />
      <CardContent>
        <Box component="form" onSubmit={(event) => void handleDelete(event)} sx={{ display: 'grid', gap: 1.5 }}>
          {needsPassword ? (
            <label>
              {t('Your password')}
              <Input type="password" autoComplete="current-password" aria-label={t('Your password')} value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {t('You signed up with Google, so no password is needed. We will email you a code instead.')}
            </Typography>
          )}
          <label>
            {t('Type {word} to confirm', { word: DELETE_WORD })}
            <Input aria-label={t('Type {word} to confirm', { word: DELETE_WORD })} value={confirmWord} onChange={(event) => setConfirmWord(event.target.value)} required />
          </label>
          {confirmWord && !isDeleteWord(confirmWord) && (
            <Typography variant="caption" color="text.secondary" role="status">
              {t('Type {word} to enable the button.', { word: DELETE_WORD })}
            </Typography>
          )}
          {deleteError && <Alert severity="error">{t(deleteError)}</Alert>}
          <Box>
            <Button type="submit" variant="danger" disabled={deleting || (needsPassword && !password) || !isDeleteWord(confirmWord)}>
              {deleting ? t('Deleting…') : t('Permanently delete my account')}
            </Button>
          </Box>
          <Typography variant="caption" color="text.secondary">{t("We'll email you a code to confirm it's you.")}</Typography>
        </Box>
      </CardContent>
    </Card>
  );
}
