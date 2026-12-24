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
import { MyRoleCard } from '../components/common/MyRoleCard';
import { isStepUpCancelled, useStepUp } from '../components/step-up/useStepUp';
import { useAuth } from '../context/AuthContext';
import { useScrollToSection } from '../hooks/useScrollToSection';
import { useSignInMethods } from '../hooks/useSignInMethods';
import { localDateIso } from '../utils/localDate';
import { saveBlob } from '../utils/saveBlob';
import { useI18n, type Language } from '../i18n/I18nContext';
import { PageSection } from './PageSection';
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
  const [password, setPassword] = useState('');
  const [confirmWord, setConfirmWord] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const stepUp = useStepUp(token);
  useScrollToSection('reminders');
  // V14 (GA-FR-32, D-14-3): an account created with Google has no password; the fresh email code is enough.
  const { methods } = useSignInMethods(token);
  const needsPassword = methods?.passwordSet !== false;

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
      logout();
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
    <PageSection title={t('Account')} subtitle={t('Reminders, your data, and your account')}>
      <Stack spacing={2} sx={{ maxWidth: 620 }}>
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

        <MyRoleCard user={user} />
        <SignInMethodsCard methods={methods} />

        <CohortCard token={token} />

        <AiConsentCard token={token} />

        <AssistantPermissionsCard token={token} />

        <PlanBatchesCard token={token} />

        <ConnectedAppsCard token={token} />

        <PlanHoursCard token={token} />

        {/* V89 (FR-89-12): the Dashboard's reminders line opens the page here. */}
        <Box id="reminders" sx={{ scrollMarginTop: '80px' }}><ReminderSettingsCard token={token} /></Box>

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
      </Stack>
      {stepUp.dialog}
    </PageSection>
  );
}
