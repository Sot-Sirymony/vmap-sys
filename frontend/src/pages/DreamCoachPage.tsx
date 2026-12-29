import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { deleteAiConversation, deleteAllAiConversations, listAiConversations } from '../api/aiApi';
import { DreamCoachChat } from '../components/ai/DreamCoachChat';
import { quickActionsFor } from '../components/ai/aiFocus';
import { useAiState } from '../components/ai/aiState';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../i18n/formatDate';
import { tr } from '../i18n/translate';
import type { AiConversation } from '../types/vision';
import { AiStatusNotice } from '../components/ai/AiStatusNotice';
import { PageSection } from './PageSection';
import { ICON_SIZE } from '../design/sizes';

/**
 * V9: the assistant with all past conversations (AI-FR-25). The same chat
 * opens from any page through the assistant button (AI-FR-01).
 */
export function DreamCoachPage() {
  const { token } = useAuth();
  const aiState = useAiState(token);
  const { status, setStatus } = aiState;
  const [conversations, setConversations] = useState<AiConversation[] | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [error, setError] = useState('');
  // V113 (FR-113-26): the conversation to delete, or all of them.
  const [deleting, setDeleting] = useState<AiConversation | 'ALL' | null>(null);

  const loadList = useCallback(async () => {
    if (!token) {
      return;
    }
    setError('');
    try {
      setConversations(await listAiConversations(token));
    } catch (loadError) {
      setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load the assistant.'));
    }
  }, [token]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  async function handleDelete() {
    if (!token || deleting === null) {
      return;
    }
    if (deleting === 'ALL') {
      await deleteAllAiConversations(token);
      setActiveId(null);
    } else {
      await deleteAiConversation(token, deleting.id);
      if (deleting.id === activeId) {
        setActiveId(null);
      }
    }
    await loadList();
  }

  const count = conversations?.length ?? 0;

  return (
    <PageSection title={tr('Assistant')} subtitle={tr('An AI assistant for your dreams, goals and next steps')}>
      {!aiState.known && !error && <Loading />}
      {error && <ErrorMessage message={error} tryAgain onRetry={() => void loadList()} />}
      {token && aiState.failed && <AiStatusNotice token={token} state={aiState} />}
      {status && token && (
        <Stack spacing={2}>
          <AiStatusNotice token={token} state={aiState} />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '260px 1fr' }, alignItems: 'start' }}>
            <Card>
              <CardContent sx={{ p: 1, '&:last-child': { pb: 1 } }}>
                <Button variant="secondary" onClick={() => setActiveId(null)}>
                  <Plus size={ICON_SIZE.inline} aria-hidden="true" /> {tr('New conversation')}
                </Button>
                {conversations !== null && count === 0 && (
                  <Typography variant="body2" color="text.secondary" sx={{ p: 1 }}>{tr('No conversations yet.')}</Typography>
                )}
                <List dense aria-label={tr('Conversations')}>
                  {(conversations ?? []).map((conversation) => (
                    <Box component="li" key={conversation.id} sx={{ display: 'flex', alignItems: 'center' }}>
                      <ListItemButton selected={conversation.id === activeId} onClick={() => setActiveId(conversation.id)}>
                        <ListItemText
                          primary={conversation.title}
                          secondary={formatDate(new Date(conversation.updatedAt))}
                          slotProps={{ primary: { noWrap: true } }}
                        />
                      </ListItemButton>
                      <IconButton size="small" aria-label={tr('Delete conversation {title}', { title: conversation.title })} onClick={() => setDeleting(conversation)}>
                        <Trash2 size={ICON_SIZE.inline} />
                      </IconButton>
                    </Box>
                  ))}
                </List>
                {count > 0 && (
                  <Button variant="secondary" onClick={() => setDeleting('ALL')}>
                    <Trash2 size={ICON_SIZE.inline} aria-hidden="true" /> {tr('Delete all conversations')}
                  </Button>
                )}
              </CardContent>
            </Card>
            {/* The box sticks to the foot of the screen, which a card that hides its overflow would stop. */}
            <Card sx={{ overflow: 'visible', minWidth: 0 }}>
              <CardContent>
                <DreamCoachChat
                  layout="page"
                  token={token}
                  status={status}
                  onStatusChange={setStatus}
                  conversationId={activeId}
                  onConversationChange={setActiveId}
                  onSent={() => void loadList()}
                  focus={{ page: '/dream-coach' }}
                  quickActions={quickActionsFor('/dream-coach')}
                  onNewConversation={() => setActiveId(null)}
                />
              </CardContent>
            </Card>
          </Box>
        </Stack>
      )}
      {deleting !== null && (
        <ConfirmDialog danger busyLabel={tr('Deleting…')} onConfirm={handleDelete} onClose={() => setDeleting(null)}
          title={deleting === 'ALL' ? tr('Delete all conversations?') : tr('Delete this conversation?')}
          confirmLabel={deleting === 'ALL' ? tr('Delete all conversations') : tr('Delete conversation')}
          message={deleting === 'ALL'
            ? tr(count === 1 ? 'Your 1 conversation with the assistant will be deleted. This cannot be undone. Your plan and journals are not affected.'
              : 'All {count} of your conversations with the assistant will be deleted. This cannot be undone. Your plan and journals are not affected.', { count })
            : tr('"{title}" will be deleted. This cannot be undone. Your plan is not affected.', { title: deleting.title })} />
      )}
    </PageSection>
  );
}
