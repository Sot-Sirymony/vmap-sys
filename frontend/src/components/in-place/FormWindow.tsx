import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import Backdrop from '@mui/material/Backdrop';
import CircularProgress from '@mui/material/CircularProgress';
import { Link, type SetURLSearchParams } from 'react-router';
import { lazyPart } from '../common/lazyPart';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import { PartErrorBoundary } from '../common/PartErrorBoundary';
import { FormLayerContext, type FormLayer } from '../common/Modal';
import type { FormTarget } from './InPlaceContext';

const page = <T extends string>(load: () => Promise<Record<T, ComponentType>>, name: T) =>
  lazyPart(() => load().then((module) => ({ default: module[name] })));

const DreamWindow = lazyPart(() => import('./SingleWindows').then((module) => ({ default: module.DreamWindow })));
const ContactWindow = lazyPart(() => import('./SingleWindows').then((module) => ({ default: module.ContactWindow })));

const PAGES = {
  goal: page(() => import('../../pages/GoalsPage'), 'GoalsPage'),
  step: page(() => import('../../pages/StepsPage'), 'StepsPage'),
  task: page(() => import('../../pages/TasksBoardPage'), 'TasksBoardPage'),
  obstacle: page(() => import('../../pages/ObstaclesPage'), 'ObstaclesPage'),
  helper: page(() => import('../../pages/HelpersPage'), 'HelpersPage'),
  partner: page(() => import('../../pages/PartnersPage'), 'PartnersPage'),
  message: page(() => import('../../pages/CommunicationBuilderPage'), 'CommunicationBuilderPage'),
  dream: page(() => import('../../pages/DreamsPage'), 'DreamsPage'),
  area: page(() => import('../../pages/VisionAreasPage'), 'VisionAreasPage'),
};

/** After this long with nothing to show, the window gives up. */
const PATIENCE_MS = 15000;

/**
 * V121: one window over the page. It shows the list page's own form, so that there is one form and not two,
 * and closes when the last window of that page has gone.
 */
export function FormWindow({ target, onDone }: Readonly<{ target: FormTarget; onDone: (created?: number) => void }>) {
  const { showToast } = useToast();
  const [params, setValues] = useState(() => {
    const initial = new URLSearchParams(target.search);
    // The person asked for the form, not the guide for a first dream.
    if (target.form === 'dream' && initial.has('create')) initial.set('form', '1');
    return initial;
  });
  const [shown, setShown] = useState(false);
  const open = useRef(0);
  const createdId = useRef<number | undefined>(undefined);
  const done = useRef(onDone);
  done.current = onDone;
  const finish = useCallback(() => done.current(createdId.current), []);

  const setParams = useCallback<SetURLSearchParams>((next) => {
    setValues((current) => new URLSearchParams(
      (typeof next === 'function' ? next(current) : next) as URLSearchParams));
  }, []);

  const opened = useCallback(() => {
    open.current += 1;
    setShown(true);
    return () => {
      open.current -= 1;
      // One window may hand over to the next; only when none follows is this done.
      setTimeout(() => {
        if (open.current === 0) finish();
      }, 0);
    };
  }, [finish]);

  useEffect(() => {
    if (shown) return undefined;
    const timer = setTimeout(() => {
      showToast(tr('That could not be opened.'), { kind: 'error' });
      finish();
    }, PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [shown, showToast, finish]);

  const id = Number(params.get('id') ?? params.get('edit'));
  const link = useMemo(() => {
    const way = (to: string, label: string) => <p className="form-window-link"><Link to={to}>{label}</Link></p>;
    if (target.form === 'dream' && params.has('id')) return way(`/dreams/${params.get('id')}`, tr('Open the map'));
    if (target.form === 'area' && params.has('edit')) return way(`/dreams?visionAreaId=${params.get('edit')}`, tr('View dreams'));
    return undefined;
    // Fixed when the window opens: the page takes its parameters away once it has read them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const layer = useMemo<FormLayer>(() => ({
    params, setParams, opened, link, fromEntry: target.fromEntry,
    // An entry leads to the task that was made for it, not to another one added after it.
    created: (value) => { createdId.current = target.fromEntry ? createdId.current ?? value : value; },
  }), [params, setParams, opened, link, target.fromEntry]);

  const [single] = useState(() => (target.form === 'contact' || (target.form === 'dream' && params.has('id')) ? { form: target.form, id } : null));
  const Page = target.form === 'contact' ? null : PAGES[target.form];

  return (
    <FormLayerContext.Provider value={layer}>
      {!shown && <Backdrop open sx={{ zIndex: (theme) => theme.zIndex.modal }}><CircularProgress aria-label={tr('Loading...')} /></Backdrop>}
      <PartErrorBoundary>
        <Suspense fallback={null}>
          {single ? (
            single.form === 'contact'
              ? <ContactWindow id={single.id} onDone={finish} />
              : <DreamWindow id={single.id} onDone={finish} />
          ) : Page && <div hidden data-testid="form-window-page"><Page /></div>}
        </Suspense>
      </PartErrorBoundary>
    </FormLayerContext.Provider>
  );
}
