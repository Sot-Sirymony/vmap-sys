import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ApiError } from '../api/apiClient';
import { approveConsentRequest, denyConsentRequest, getConsentRequest } from '../api/connectorApi';
import { LanguageSwitch } from '../components/auth/LanguageSwitch';
import { BrandMark } from '../components/common/BrandMark';
import { Button } from '../components/common/Button';
import { Loading } from '../components/common/Loading';
import { ProblemMessage } from '../components/common/ProblemMessage';
import { useAuth } from '../context/AuthContext';
import { tr } from '../i18n/translate';
import type { ConsentRequest } from '../types/connector';
import { forgetConnectRequest, pendingConnectRequest, rememberConnectRequest } from '../utils/connectRequest';
import { LOGO_SIZE } from '../design/sizes';
import type { Problem } from '../utils/problem';

/**
 * V72 (FR-72-03 to FR-72-05): "Allow Claude to use your plan?". Claude sends
 * the browser here; the user is already signed in (ProtectedRoute). Reading
 * the plan is always included; changing it is a separate box, unticked by
 * default (Q-72-03). Allow is the one primary button (DESIGN.md).
 * V72.1 (FR-72.1-30): a third box, archive and restore, only with changing.
 * V73 (FR-73-23, FR-73-34): two groups, "Your plan" and "Private
 * reflections". The fourth box, reflections, is unticked by default and does
 * not need the others; Claude also needs AI turned on in Settings to use it.
 * V114 (FR-114-30 to FR-114-33): another account, a question that is too old, and buttons that say what they do.
 */
export function ConnectPage() {
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [key] = useState(() => pendingConnectRequest(location.search));
  const [request, setRequest] = useState<ConsentRequest | null>(null);
  const [error, setError] = useState<Problem | null>(null);
  const [tooOld, setTooOld] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [allowWrite, setAllowWrite] = useState(false);
  const [allowArchive, setAllowArchive] = useState(false);
  const [allowReflections, setAllowReflections] = useState(false);
  const [allowSharing, setAllowSharing] = useState(false);
  const [allowCriticism, setAllowCriticism] = useState(false);
  const [allowSituation, setAllowSituation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!token || !key) return;
    let active = true;
    getConsentRequest(token, key)
      .then((next) => { if (active) setRequest(next); })
      .catch((caught: unknown) => {
        if (active) showProblem(caught);
      });
    return () => { active = false; };
  }, [token, key, attempt]);

  /** The server knows a question for 10 minutes, and until it is answered. */
  function showProblem(caught: unknown) {
    if (caught instanceof ApiError && caught.status === 404) {
      forgetConnectRequest();
      setRequest(null);
      setTooOld(true);
      return;
    }
    setError({ error: caught, fallback: 'Something went wrong. Try again.' });
  }

  const loadAgain = () => {
    setError(null);
    setAttempt(attempt + 1);
  };

  const changeAccount = () => {
    if (!key) return;
    // Signing out forgets the question; this person still wants to answer it.
    logout();
    rememberConnectRequest('/connect', `?request=${key}`);
  };

  const finish = async (answer: () => Promise<{ redirectUrl: string }>) => {
    setBusy(true);
    setError(null);
    try {
      const { redirectUrl } = await answer();
      forgetConnectRequest();
      setLeaving(true);
      window.location.assign(redirectUrl);
    } catch (caught) {
      showProblem(caught);
      setBusy(false);
    }
  };

  const allow = () => {
    if (!token || !key) return;
    const scopes = [
      'plan.read',
      ...(allowWrite ? ['plan.write'] : []),
      ...(allowWrite && allowArchive ? ['plan.archive'] : []),
      ...(asksReflections && allowReflections ? ['reflections'] : []),
      ...(asksSharing && allowWrite && allowSharing ? ['sharing'] : []),
      ...(asksCriticism && allowReflections && allowCriticism ? ['criticism'] : []),
      ...(asksSituation && allowSituation ? ['situation'] : []),
      'offline_access',
    ];
    void finish(() => approveConsentRequest(token, key, scopes));
  };

  const cancel = () => {
    if (!token || !key) return;
    void finish(() => denyConsentRequest(token, key));
  };

  const asksWrite = request?.scopes.includes('plan.write') ?? false;
  // Claude asks for every scope it supports; archive is offered whenever changing is.
  const asksArchive = asksWrite;
  const asksReflections = request?.scopes.includes('reflections') ?? false;
  // V150 (FR-150-01): unticked; without changing items it is read only.
  const asksSituation = request?.scopes.includes('situation') ?? false;
  // V74 (FR-74-27, FR-74-50): both unticked; sharing needs changing, criticism needs reflections.
  const asksSharing = asksWrite && (request?.scopes.includes('sharing') ?? false);
  const asksCriticism = asksReflections && (request?.scopes.includes('criticism') ?? false);

  return (
    <Box component="main" sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, bgcolor: 'background.default' }}>
      <Card sx={{ width: '100%', maxWidth: 520 }}>
        <CardContent>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <BrandMark size={LOGO_SIZE.connect} />
              <Typography variant="subtitle2" component="p" color="text.secondary" sx={{ flex: 1 }}>Vision Map</Typography>
              <LanguageSwitch />
            </Stack>

            {!key && (
              <>
                <Typography variant="h5" component="h1">{tr('Connect Claude')}</Typography>
                <Alert severity="info">
                  {tr('There is no connection request here. Start in Claude: Settings → Connectors → Add custom connector.')}
                </Alert>
                <Link component={RouterLink} to="/connect/claude">{tr('How to use VMS in Claude')}</Link>
              </>
            )}

            {tooOld && (
              <>
                <Typography variant="h5" component="h1">{tr('Connect Claude')}</Typography>
                <Alert severity="info">
                  {tr('This question from Claude is older than 10 minutes. Go back to Claude and choose Connect again.')}
                </Alert>
                <Button onClick={() => navigate('/today')}>{tr('Go to Today')}</Button>
                <Link component={RouterLink} to="/connect/claude" sx={{ textAlign: 'center' }}>{tr('How to use VMS in Claude')}</Link>
              </>
            )}

            {key && !request && !error && !tooOld && <Loading />}

            {key && error && !request && (
              <>
                <Typography variant="h5" component="h1">{tr('Connect Claude')}</Typography>
                <ProblemMessage problem={error} />
                <Button onClick={loadAgain}>{tr('Try again')}</Button>
              </>
            )}

            {request && (
              <>
                <Typography variant="h5" component="h1">
                  {tr('Allow {app} to use your plan?', { app: request.appName })}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {tr('Signed in as {name}. After you answer, you go back to {host}.', { name: user?.fullName ?? '', host: request.redirectHost })}
                </Typography>

                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{user?.email}</Typography>
                  <Button variant="text" onClick={changeAccount} disabled={busy}>{tr('Use another account')}</Button>
                </Box>

                {!request.allowed ? (
                  <Alert severity="info">{tr(request.notAllowedReason ?? '')}</Alert>
                ) : (
                  <>
                    <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>{tr('Your plan')}</Typography>
                    <Box>
                      <Typography sx={{ fontWeight: 600 }}>{tr('Claude will be able to:')}</Typography>
                      <Box component="ul" sx={{ listStyle: 'disc', mt: 0.5, mb: 0, pl: 3 }}>
                        <li><Typography variant="body2">{tr('Read your dreams, goals, steps, tasks, obstacles and helpers, and what is on Today.')}</Typography></li>
                        <li><Typography variant="body2">{tr('Read your week plan, reviews, follow-ups, checklists, habits, Streamline reviews, assessments, saved reports and learning journey, and make files you can download once.')}</Typography></li>
                      </Box>
                    </Box>
                    {asksWrite && (
                      <FormControlLabel
                        control={<Checkbox checked={allowWrite} onChange={(event) => setAllowWrite(event.target.checked)} />}
                        label={(
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Add and change items in my plan')}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {tr('Edit titles, dates, priorities, statuses, progress and order; move items; add notes, helpers, partners, messages and reviews. Claude shows you each change first, and you can undo it for 7 days.')}
                            </Typography>
                          </Box>
                        )}
                      />
                    )}
                    {asksArchive && (
                      <FormControlLabel
                        disabled={!allowWrite}
                        control={(
                          <Checkbox
                            checked={allowWrite && allowArchive}
                            onChange={(event) => setAllowArchive(event.target.checked)}
                          />
                        )}
                        label={(
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Archive and restore items')}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {allowWrite
                                ? tr('Claude shows what else is affected and asks you first. Archived items can be restored. Nothing is ever deleted.')
                                : tr('Tick the box above first.')}
                            </Typography>
                          </Box>
                        )}
                      />
                    )}
                    {asksSharing && (
                      <FormControlLabel
                        disabled={!allowWrite}
                        control={(
                          <Checkbox
                            checked={allowWrite && allowSharing}
                            onChange={(event) => setAllowSharing(event.target.checked)}
                          />
                        )}
                        label={(
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Create links that show my plan or reports to people outside VMS')}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {allowWrite
                                ? tr('Claude asks you first, and you can revoke a link any time in the app.')
                                : tr('Tick "Add and change items in my plan" first.')}
                            </Typography>
                          </Box>
                        )}
                      />
                    )}
                    {asksSituation && (
                      <FormControlLabel
                        control={<Checkbox checked={allowSituation} onChange={(event) => setAllowSituation(event.target.checked)} />}
                        label={(
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Read and change My situation and money')}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {tr('My situation, step costs, the money for each dream and early warnings. What you marked Don\'t send to AI is never sent, and files stay in VMS. Changing needs "Add and change items in my plan". Claude also needs AI turned on in Settings → AI.')}
                            </Typography>
                          </Box>
                        )}
                      />
                    )}
                    {asksReflections && (
                      <>
                        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600, pt: 1 }}>{tr('Private reflections')}</Typography>
                        <FormControlLabel
                          control={<Checkbox checked={allowReflections} onChange={(event) => setAllowReflections(event.target.checked)} />}
                          label={(
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Read and write my private reflections')}</Typography>
                              <Typography variant="body2" color="text.secondary">
                                {tr('Your fear and gratitude journals, attitude check-ins, Daily Log reflections, goal gaps, setbacks, and character and relationship entries. Claude also needs AI turned on in Settings → AI.')}
                              </Typography>
                            </Box>
                          )}
                        />
                        {asksCriticism && (
                          <FormControlLabel
                            disabled={!allowReflections}
                            control={(
                              <Checkbox
                                checked={allowReflections && allowCriticism}
                                onChange={(event) => setAllowCriticism(event.target.checked)}
                              />
                            )}
                            label={(
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Include my criticism log')}</Typography>
                                <Typography variant="body2" color="text.secondary">
                                  {allowReflections
                                    ? tr('What was said, what is useful and what you will change. Who said it is never sent.')
                                    : tr('Tick the box above first.')}
                                </Typography>
                              </Box>
                            )}
                          />
                        )}
                        {allowReflections && (
                          <Alert severity="warning">
                            {tr('Your reflections are personal. When Claude reads them, they are sent to Anthropic. You can stop sharing them any time in Account → Connected apps.')}
                          </Alert>
                        )}
                      </>
                    )}
                    <Box>
                      <Typography sx={{ fontWeight: 600 }}>{tr('Claude will not see:')}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {asksReflections && allowReflections
                          ? (allowCriticism && asksCriticism
                            ? tr('Who said a criticism, obstacle conflict notes, or your account, security and admin settings.')
                            : tr('Your criticism journal, obstacle conflict notes, or your account, security and admin settings.'))
                          : tr('Your journals, Daily Log reflections, gratitude, private logs, or your account and security settings.')}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {tr('What Claude reads is sent to Anthropic to answer you. You can disconnect any time in Account → Connected apps.')}
                    </Typography>
                  </>
                )}

                {error && <ProblemMessage problem={error} />}
                {leaving && <Typography variant="body2">{tr('Going back to Claude...')}</Typography>}

                <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                  <Button variant="secondary" onClick={cancel} disabled={busy}>{request.allowed ? tr('Don\'t allow') : tr('Back to Claude')}</Button>
                  {request.allowed && <Button onClick={allow} disabled={busy}>{busy ? tr('Connecting...') : tr('Allow')}</Button>}
                </Stack>
              </>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
