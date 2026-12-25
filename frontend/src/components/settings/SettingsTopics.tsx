import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '../common/Button';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { TopicDirtyContext } from './topicDirty';

export type SettingsTopic = {
  /** The name in the address: /settings/account#reminders. */
  id: string;
  label: string;
  /** The present choice, under the name in the list. */
  present?: string;
  /** Whether the preview stands with this topic. */
  preview?: boolean;
  content: ReactNode;
};

type SettingsTopicsProps = Readonly<{
  /** What a screen reader calls the list. */
  label: string;
  topics: SettingsTopic[];
  /** Other names an address may use for a topic. */
  aliases?: Record<string, string>;
  preview?: ReactNode;
  /** The preview as a small bar on a phone. */
  phonePreview?: ReactNode;
}>;

/**
 * V105 (FR-105-18 to FR-105-23, FR-105-31): a list of topics with the present
 * choice of each, and one topic open at a time. The address names the topic, so
 * links, reload, Back and bookmarks work. A computer opens the first topic by
 * itself; a phone shows the list.
 */
export function SettingsTopics({ label, topics, aliases = {}, preview, phonePreview }: SettingsTopicsProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isPhone = useMediaQuery('(max-width:899.95px)');
  const [previewClosed, setPreviewClosed] = useState(false);
  const claims = useRef(new Set<() => boolean>());
  const panel = useRef<HTMLElement>(null);

  const named = location.hash.slice(1);
  const asked = topics.find((topic) => topic.id === (aliases[named] ?? named));
  const open = asked ?? (isPhone ? undefined : topics[0]);

  const claim = useCallback((isDirty: () => boolean) => {
    claims.current.add(isDirty);
    return () => {
      claims.current.delete(isDirty);
    };
  }, []);

  const mayLeave = () => ![...claims.current].some((isDirty) => isDirty())
    || window.confirm(tr('Leave this topic? What you typed here is not saved.'));

  // On a phone the topic takes the list's place, so the reading position moves to it.
  const askedId = asked?.id;
  useEffect(() => {
    if (isPhone && askedId) panel.current?.focus();
  }, [isPhone, askedId]);

  function choose(event: MouseEvent, id: string) {
    if (id !== open?.id && !mayLeave()) event.preventDefault();
  }

  function back() {
    if (!mayLeave()) return;
    if ((location.state as { fromTopics?: boolean } | null)?.fromTopics) navigate(-1);
    else navigate({ search: location.search, hash: '' }, { replace: true });
  }

  const list = (
    <Box component="nav" aria-label={label}>
      <Box component="ul" className="settings-topics">
        {topics.map((topic) => (
          <li key={topic.id}>
            <Link to={{ search: location.search, hash: `#${topic.id}` }} state={{ fromTopics: true }} replace={!isPhone}
              className="settings-topic" aria-current={topic.id === open?.id ? 'page' : undefined}
              onClick={(event) => choose(event, topic.id)}>
              <span className="settings-topic__text">
                <span className="settings-topic__name">{topic.label}</span>
                {topic.present && <span className="settings-topic__present">{topic.present}</span>}
              </span>
              {isPhone && <ChevronRight size={ICON_SIZE.control} aria-hidden />}
            </Link>
          </li>
        ))}
      </Box>
    </Box>
  );

  if (!open) return list;

  const body = (
    <TopicDirtyContext.Provider value={claim}>
      <Box component="section" key={open.id} ref={panel} tabIndex={-1} aria-label={open.label} sx={{ minWidth: 0 }}>
        {open.content}
      </Box>
    </TopicDirtyContext.Provider>
  );

  if (isPhone) {
    return (
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <Box>
          <Button variant="text" onClick={back}><ChevronLeft size={ICON_SIZE.control} aria-hidden /> {tr('Back')}</Button>
          <Typography variant="h2">{open.label}</Typography>
        </Box>
        {open.preview && phonePreview && !previewClosed && (
          <Box className="settings-preview-bar" role="group" aria-label={tr('Preview')}>
            <Box sx={{ flex: 1, minWidth: 0 }}>{phonePreview}</Box>
            <IconButton aria-label={tr('Close the preview')} onClick={() => setPreviewClosed(true)}>
              <X size={ICON_SIZE.control} />
            </IconButton>
          </Box>
        )}
        {body}
      </Box>
    );
  }

  return (
    <Box className="settings-layout" data-preview={open.preview && preview ? 'true' : undefined}>
      {list}
      {body}
      {open.preview && preview && <Box className="settings-layout__preview">{preview}</Box>}
    </Box>
  );
}
