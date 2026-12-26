import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useMessageName } from '../../hooks/usePageTitle';
import { tr } from '../../i18n/translate';
import { sendWaitingFailures } from '../../utils/pageFailures';
import { askRelease, reloadForPage, reloadNow, waitingBuild } from '../../utils/release';
import { hasUnsavedWork } from '../../utils/unsavedWork';
import { updateNow } from '../../utils/updateNow';
import { Button } from './Button';
import { ErrorCatcher, type Problem } from './ErrorCatcher';
import { FileLoadError } from './lazyPart';
import { Loading } from './Loading';

/** Why a page's file could not be loaded; 'asking' until that is known. */
type Reason = 'asking' | 'offline' | 'connection' | 'release' | 'file';

const TRY_CONNECTION_EVERY_MS = 5000;

function reasonText(reason: Reason) {
  if (reason === 'offline') return tr('You are offline. This page opens when the connection is back.');
  if (reason === 'connection') return tr('The connection was lost. Your saved work is safe.');
  if (reason === 'release') return tr('A new version is ready. Update to open this page.');
  return tr('Its file could not be loaded. Your saved work is safe.');
}

type ProblemPageProps = Readonly<{
  title: string;
  text: string;
  reference?: string;
  action: { label: string; onClick: () => void };
}>;

/** The message in the place of the page. Its title takes the focus, so it is read out (NFR-100-04). */
function ProblemPage({ title, text, reference, action }: ProblemPageProps) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  useMessageName(title);
  useEffect(() => heading.current?.focus(), []);
  const [way, to] = isAuthenticated ? [tr('Go to Today'), '/today'] : [tr('Go to sign in'), '/login'];
  return (
    <section className="page-problem" aria-labelledby="page-problem-title">
      <h1 id="page-problem-title" ref={heading} tabIndex={-1} aria-describedby="page-problem-text">{title}</h1>
      <p id="page-problem-text" role="status">{text}</p>
      {reference && <p className="page-problem-reference">{tr('Reference: {reference}', { reference })}</p>}
      <div className="row-actions">
        <Button onClick={action.onClick}>{action.label}</Button>
        <Button variant="text" onClick={() => navigate(to)}>{way}</Button>
      </div>
    </section>
  );
}

/** FR-100-01, FR-100-02, FR-100-08 to FR-100-11: finds out why the file is missing and does the least that helps. */
function LoadProblem({ onRetry }: Readonly<{ onRetry: () => void }>) {
  const { pathname } = useLocation();
  const [reason, setReason] = useState<Reason>(navigator.onLine ? 'asking' : 'offline');
  const retry = useEffectEvent(() => {
    void sendWaitingFailures();
    onRetry();
  });

  useEffect(() => {
    let shown = true;
    if (reason === 'asking') {
      void askRelease().then((answer) => {
        if (!shown) return;
        if (answer === 'unreachable') {
          setReason('connection');
        } else if (!reloadForPage(pathname)) {
          setReason(waitingBuild() ? 'release' : 'file');
        }
      });
    }
    return () => { shown = false; };
  }, [reason, pathname]);

  // FR-100-02: the page opens by itself. A device often stays "online" on a network that leads nowhere, so that is asked too.
  const waitsForConnection = reason === 'offline' || reason === 'connection';
  useEffect(() => {
    if (!waitsForConnection) return undefined;
    let shown = true;
    const online = () => retry();
    const timer = setInterval(() => {
      if (!navigator.onLine) return;
      void askRelease().then((answer) => { if (shown && answer !== 'unreachable') retry(); });
    }, TRY_CONNECTION_EVERY_MS);
    window.addEventListener('online', online);
    return () => {
      shown = false;
      clearInterval(timer);
      window.removeEventListener('online', online);
    };
  }, [waitsForConnection]);

  if (reason === 'asking') return <Loading />;
  const tryAgain = () => {
    // Some browsers remember a file that failed for as long as the page is open; only a reload asks for it again.
    if (reason === 'file' && !hasUnsavedWork()) reloadNow();
    else onRetry();
  };
  return (
    <ProblemPage
      title={tr('This page could not be opened')}
      text={reasonText(reason)}
      action={reason === 'release' ? { label: tr('Update'), onClick: updateNow } : { label: tr('Try again'), onClick: tryAgain }}
    />
  );
}

function PageProblem({ problem, onRetry }: Readonly<{ problem: Problem; onRetry: () => void }>) {
  if (problem.error instanceof FileLoadError) {
    return <LoadProblem onRetry={onRetry} />;
  }
  return (
    <ProblemPage
      title={tr('Something went wrong on this page')}
      text={tr('Your saved work is safe.')}
      reference={problem.reference}
      action={{ label: tr('Try again'), onClick: onRetry }}
    />
  );
}

/**
 * V100 (BR-100-1): stands around the page, inside the menu and top bar, so no
 * failure of a page can take those away. Another page, or Back, clears it.
 */
export function PageErrorBoundary({ children, frame = (page) => page }: Readonly<{ children: ReactNode; frame?: (page: ReactNode) => ReactNode }>) {
  const { key } = useLocation();
  return (
    <ErrorCatcher place="page-draw" resetKey={key} fallback={(problem, retry) => frame(<PageProblem problem={problem} onRetry={retry} />)}>
      {children}
    </ErrorCatcher>
  );
}
