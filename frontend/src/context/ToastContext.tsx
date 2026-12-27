import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { tr } from '../i18n/translate';
import { ICON_SIZE } from '../design/sizes';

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

let nextToastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  // Timers still waiting to dismiss a toast; cleared on unmount so none fires after the provider is gone.
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message: string, options?: ToastOptions) => {
    const id = ++nextToastId;
    const key = options?.key;
    setToasts((current) => [...current.filter((toast) => !key || toast.key !== key), {
      id, key, message, action: options?.action, secondAction: options?.secondAction, kind: options?.kind ?? 'success',
      untilPageChange: options?.untilPageChange, followUp: options?.followUp,
    }]);
    const duration = options?.duration ?? (options?.action ? null : 6000);
    if (duration === null) {
      return;
    }
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      dismiss(id);
    }, duration);
    timers.current.add(timer);
  }, [dismiss]);

  const pageChanged = useCallback(() => {
    setToasts((current) => (current.some((toast) => toast.untilPageChange) ? current.filter((toast) => !toast.untilPageChange) : current));
  }, []);
  const dropFollowUps = useCallback(() => {
    setToasts((current) => current.filter((toast) => !toast.followUp));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, pageChanged, dropFollowUps }}>
      {children}
      {/* BRD 41 §5.3 — flags: non-blocking, bottom-left (bottom-centre on
          phones), a status icon, a close button. Each is a status region. */}
      <div className="toast-stack">
        {toasts.map((toast) => {
          const Icon = FLAG_ICONS[toast.kind];
          return (
          <div className={`toast toast--${toast.kind}`} key={toast.id} role={toast.kind === 'error' ? 'alert' : 'status'}>
            <Icon size={ICON_SIZE.control} aria-hidden className="toast-icon" />
            <span className="toast-message">{toast.message}</span>
            {[toast.action, toast.secondAction].map((action) => action && (
              <button
                key={action.label}
                type="button"
                className="toast-action"
                data-undo={action.label === tr('Undo') ? '' : undefined}
                onClick={() => {
                  action.onClick();
                  if (!action.keep) dismiss(toast.id);
                }}
              >
                {action.label}
              </button>
            ))}
            <button type="button" className="toast-close" aria-label={tr('Dismiss')} onClick={() => dismiss(toast.id)}>
              <X size={ICON_SIZE.inline} aria-hidden />
            </button>
          </div>
          );
        })}
      </div>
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
