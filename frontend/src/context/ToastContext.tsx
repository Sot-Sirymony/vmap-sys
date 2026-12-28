import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { tr } from '../i18n/translate';
import { ICON_SIZE } from '../design/sizes';
import { useSingleKeys } from '../utils/singleKeys';

/** BRD 41 §5.3: what a flag reports. Success by default (a confirmation). */
export type FlagKind = 'success' | 'info' | 'warning' | 'error';

const FLAG_ICONS = { success: CircleCheck, info: Info, warning: TriangleAlert, error: CircleAlert } as const;

type ToastAction = {
  label: string;
  onClick: () => void;
  /** V115 (FR-115-05): the message stays after it, such as Undo after Show. */
  keep?: boolean;
};

type Toast = {
  id: number;
  message: string;
  action?: ToastAction;
  secondAction?: ToastAction;
  kind: FlagKind;
  /** Milliseconds until it goes by itself, or null. */
  duration: number | null;
  untilPageChange?: boolean;
  followUp?: boolean;
  key?: string;
};

type ToastOptions = {
  /** FR-25.1: an optional action turns a toast into a non-blocking prompt. */
  action?: ToastAction;
  /** V102 (FR-102-04): a second one beside it, such as Restore all beside Undo. */
  secondAction?: ToastAction;
  /**
   * Milliseconds before auto-dismiss. BRD 41 §5.3: 6 seconds by default; a
   * flag with an action (e.g. Undo) stays until it is closed, unless a
   * duration is given.
   */
  duration?: number;
  kind?: FlagKind;
  /** V100 (D-100-5): also goes away when the page changes. For Undo of something done on this page. */
  untilPageChange?: boolean;
  /** V100 (FR-100-23): a question that follows a change; it goes away when that change is undone. */
  followUp?: boolean;
  /** V103 (FR-103-28): a message with the same key takes the place of the earlier one. */
  key?: string;
};

type ToastContextValue = {
  showToast: (message: string, options?: ToastOptions) => void;
  /** V100: called by the frame of the app when another page opens. */
  pageChanged: () => void;
  /** V100: takes away the questions that followed a change which was undone. */
  dropFollowUps: () => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

/** V116: for an Undo inside an open window, which is newer than any message behind it. */
export const UNDO_IN_WINDOW = Number.MAX_SAFE_INTEGER;

let nextToastId = 0;

/**
 * V116 (FR-116-01, FR-116-02): the one place for messages. It stands on the page
 * before the first message, because a screen reader hears what changes in a
 * place it knows, and in the body itself, so that no open window hides it: a
 * window marks everything beside it as hidden, and this takes the mark off.
 * Confirmations are read when the reader is free, errors at once.
 */
function ToastStack({ toasts, onDismiss }: Readonly<{ toasts: Toast[]; onDismiss: (id: number) => void }>) {
  const stack = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = stack.current;
    if (!element) return undefined;
    const show = () => {
      if (element.hasAttribute('aria-hidden')) element.removeAttribute('aria-hidden');
    };
    show();
    const observer = new MutationObserver(show);
    observer.observe(element, { attributes: true, attributeFilter: ['aria-hidden'] });
    return () => observer.disconnect();
  }, []);
  const errors = toasts.filter((toast) => toast.kind === 'error');
  const others = toasts.filter((toast) => toast.kind !== 'error');
  const items = (list: Toast[]) => list.map((toast) => <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />);
  return createPortal(
    <div className="toast-stack" ref={stack}>
      {/* The places are always there and say what is added; the role names one only while it holds something. */}
      <div className="toast-place" role={others.length ? 'status' : undefined} aria-live="polite" aria-atomic="false" aria-relevant="additions">{items(others)}</div>
      <div className="toast-place" role={errors.length ? 'alert' : undefined} aria-live="assertive" aria-atomic="false" aria-relevant="additions">{items(errors)}</div>
    </div>,
    document.body,
  );
}

/** BRD 41 §5.3 — one flag: a status icon, the words, its actions and a close button. */
function ToastItem({ toast, onDismiss }: Readonly<{ toast: Toast; onDismiss: (id: number) => void }>) {
  const singleKeys = useSingleKeys();
  // FR-116-05: a message that goes by itself waits while the mouse or the focus is on it.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const left = useRef(toast.duration);
  const held = hovered || focused;
  useEffect(() => {
    if (left.current === null || held) return undefined;
    const started = Date.now();
    const timer = setTimeout(() => onDismiss(toast.id), left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(0, (left.current ?? 0) - (Date.now() - started));
    };
  }, [held, onDismiss, toast.id]);

  const Icon = FLAG_ICONS[toast.kind];
  const actions = [toast.action, toast.secondAction].filter((action) => action !== undefined);
  const undo = tr('Undo');
  const hint = singleKeys && actions.some((action) => action.label === undo) ? tr('Press u to undo.') : undefined;
  return (
    <div className={`toast toast--${toast.kind}`} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
      <Icon size={ICON_SIZE.control} aria-hidden className="toast-icon" />
      <span className="toast-message">{toast.message}</span>
      {/* FR-116-04: said, and in the tooltip of the button. */}
      {hint && <span className="sr-only">{hint}</span>}
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          className="toast-action"
          data-undo={action.label === undo ? toast.id : undefined}
          title={action.label === undo ? hint : undefined}
          onClick={() => {
            action.onClick();
            if (!action.keep) onDismiss(toast.id);
          }}
        >
          {action.label}
        </button>
      ))}
      <button type="button" className="toast-close" aria-label={tr('Dismiss')} onClick={() => onDismiss(toast.id)}>
        <X size={ICON_SIZE.inline} aria-hidden />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message: string, options?: ToastOptions) => {
    const id = ++nextToastId;
    const key = options?.key;
    setToasts((current) => [...current.filter((toast) => !key || toast.key !== key), {
      id, key, message, action: options?.action, secondAction: options?.secondAction, kind: options?.kind ?? 'success',
      untilPageChange: options?.untilPageChange, followUp: options?.followUp,
      duration: options?.duration ?? (options?.action ? null : 6000),
    }]);
  }, []);

  const pageChanged = useCallback(() => {
    setToasts((current) => (current.some((toast) => toast.untilPageChange) ? current.filter((toast) => !toast.untilPageChange) : current));
  }, []);
  const dropFollowUps = useCallback(() => {
    setToasts((current) => current.filter((toast) => !toast.followUp));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, pageChanged, dropFollowUps }}>
      {children}
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return context;
}

/** V86: for shared parts used both inside and outside the provider; without one, messages are dropped. */
export function useOptionalToast() {
  return useContext(ToastContext) ?? { showToast: () => undefined, pageChanged: () => undefined, dropFollowUps: () => undefined };
}
