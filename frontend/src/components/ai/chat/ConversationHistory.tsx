import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ArrowLeft, Trash2 } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import { deleteAiConversation, listAiConversations } from '../../../api/aiApi';
import { ICON_SIZE } from '../../../design/sizes';
import { formatDate } from '../../../i18n/formatDate';
import { tr } from '../../../i18n/translate';
import type { AiConversation } from '../../../types/vision';
import { Button } from '../../common/Button';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import { ErrorMessage } from '../../common/ErrorMessage';
import { Loading } from '../../common/Loading';

type Props = {
  token: string;
  /** The conversation open behind the list. */
  activeId: number | null;
  onOpen: (id: number) => void;
  onDeleted: (id: number) => void;
  onBack: () => void;
  onLeave: () => void;
};

/** V132 (FR-132-30, FR-132-31): the saved conversations inside the panel, newest first. */
export function ConversationHistory({ token, activeId, onOpen, onDeleted, onBack, onLeave }: Readonly<Props>) {
  const [conversations, setConversations] = useState<AiConversation[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [deleting, setDeleting] = useState<AiConversation | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    listAiConversations(token)
      .then((all) => setConversations([...all].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))))
      .catch(() => setFailed(true));
  }, [token]);

  useEffect(load, [load]);

  async function handleDelete() {
    if (!deleting) return;
    await deleteAiConversation(token, deleting.id);
    setConversations((current) => (current ?? []).filter((conversation) => conversation.id !== deleting.id));
    onDeleted(deleting.id);
  }

  return (
    <div className="assistant-history">
      <div className="assistant-history-head">
        <Button variant="text" autoFocus onClick={onBack} startIcon={<ArrowLeft size={ICON_SIZE.control} aria-hidden="true" />}>{tr('Back to the chat')}</Button>
        <Link component={RouterLink} to="/dream-coach" onClick={onLeave} variant="body2">{tr('Open the Assistant page')}</Link>
      </div>
      {failed && <ErrorMessage message={tr('Your conversations could not be loaded.')} tryAgain onRetry={load} />}
      {!failed && conversations === null && <Loading />}
      {conversations?.length === 0 && <p>{tr('No conversations yet.')}</p>}
      {conversations !== null && conversations.length > 0 && (
        <List dense aria-label={tr('Conversations')}>
          {conversations.map((conversation) => (
            <li key={conversation.id} className="assistant-history-row">
              <ListItemButton selected={conversation.id === activeId} onClick={() => onOpen(conversation.id)}>
                <ListItemText primary={conversation.title} secondary={formatDate(new Date(conversation.updatedAt))}
                  slotProps={{ primary: { noWrap: true } }} />
              </ListItemButton>
              <IconButton aria-label={tr('Delete conversation {title}', { title: conversation.title })} onClick={() => setDeleting(conversation)}>
                <Trash2 size={ICON_SIZE.control} />
              </IconButton>
            </li>
          ))}
        </List>
      )}
      {deleting && (
        <ConfirmDialog above danger title={tr('Delete this conversation?')} confirmLabel={tr('Delete conversation')} busyLabel={tr('Deleting…')}
          message={tr('"{title}" will be deleted. This cannot be undone. Your plan is not affected.', { title: deleting.title })}
          onConfirm={handleDelete} onClose={() => setDeleting(null)} />
      )}
    </div>
  );
}
