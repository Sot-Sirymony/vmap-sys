import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { onAlreadySaved } from '../../api/saveNumber';
import { useToast } from '../../context/ToastContext';
import { formatTime } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import { personNow } from '../../utils/localDate';
import { useUnsaidSlowSave } from '../../utils/slowSaves';

/** Where a record of each kind opens; the ones without a page of their own open their list. */
const PLACE: Record<string, (id: number) => string> = {
  '/vision-areas': (id) => `/vision-areas?edit=${id}`,
  '/dreams': (id) => `/dreams/${id}`,
  '/goals': (id) => `/goals/${id}`,
  '/steps': (id) => `/steps/${id}`,
  '/tasks': (id) => `/tasks/${id}`,
  '/obstacles': (id) => `/obstacles?openKind=obstacle&open=${id}`,
  '/helpers': (id) => `/helpers?edit=${id}`,
  '/partners': (id) => `/partners/${id}`,
  '/communication-messages': (id) => `/communication?edit=${id}`,
  '/reviews': (id) => `/reviews/${id}`,
  '/progress-logs': () => '/tasks',
  '/habits': () => '/today',
  '/gratitude-entries': () => '/',
  '/fear-entries': () => '/journal',
};

/**
 * V118: what the whole app says about a save. FR-118-06: a second press found the first save, and the form was changed
 * in between. FR-118-14: "Still saving…" for a control that has no line of its own.
 */
export function SaveNews() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const slow = useUnsaidSlowSave();
  useEffect(() => onAlreadySaved(({ path, id, at }) => {
    const place = PLACE[path];
    showToast(tr('This was already saved at {time}. Your later changes are not in it.', { time: formatTime(personNow(new Date(at))) }), {
      kind: 'warning', key: 'already-saved',
      action: place && { label: tr('Open it'), onClick: () => navigate(place(id)) },
    });
  }), [showToast, navigate]);
  return <div role="status" className={slow ? 'slow-save-line' : 'sr-only'}>{slow ? tr('Still saving…') : ''}</div>;
}
