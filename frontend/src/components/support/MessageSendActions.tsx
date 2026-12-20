import { useEffect, useRef, useState } from 'react';
import MuiButton from '@mui/material/Button';
import { Copy, Mail, Send } from 'lucide-react';
import { markMessageSent, undoMessageSent } from '../../api/communicationApi';
import { useToast } from '../../context/ToastContext';
import { tr } from '../../i18n/translate';
import type { CommunicationMessage, MessageSentResult } from '../../types/vision';
import { Button } from '../common/Button';
import { SCREEN_READER_ONLY } from '../vision-map/tree/TreeSelectionBar';
import { changeNote } from './changeNotes';
import { mailtoLink, messageText } from './mailto';
import { ICON_SIZE } from '../../design/sizes';

/** FR-48-12: how long Undo is offered. */
export const UNDO_MS = 8000;

/**
 * V48 (FR-48-10 to FR-48-12): the message leaves VMS in one click (Copy, or
 * Open in email when the partner has an email) and "I sent it" updates the
 * message, its helper and its partner in one more, with Undo for 8 seconds.
 * VMS sends nothing itself (NFR-48-03).
 */
export function MessageSendActions({ token, message, partnerEmail, onChanged }: Readonly<{
  token: string;
  message: CommunicationMessage;
  partnerEmail?: string | null;
  onChanged: () => void;
}>) {
  const { showToast } = useToast();
  const [announcement, setAnnouncement] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingUndo, setPendingUndo] = useState<(() => void) | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(undoTimer.current), []);
  const subject = message.subject ?? '';
  const body = message.messageBody ?? '';
  const email = partnerEmail?.trim() ?? '';
  const href = email ? mailtoLink(email, subject, body) : null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(messageText(subject, body));
      setAnnouncement(tr('Copied'));
      showToast(tr('Copied'), { kind: 'info' });
    } catch {
      setAnnouncement(tr('Could not copy. Select the message and copy it.'));
      showToast(tr('Could not copy. Select the message and copy it.'), { kind: 'error' });
    }
  }

  async function sent() {
    setBusy(true);
    try {
      const result = await markMessageSent(token, message.id);
      const note = changeNote(result.changes);
      setAnnouncement(note);
      // The drawer is modal, so Undo is offered inside it too, where the keyboard can reach it (NFR-48-02).
      const undoOnce = undoer(result.undo);
      setPendingUndo(() => undoOnce);
      window.clearTimeout(undoTimer.current);
      undoTimer.current = window.setTimeout(() => setPendingUndo(null), UNDO_MS);
      showToast(note, { duration: UNDO_MS, action: { label: tr('Undo'), onClick: undoOnce } });
      onChanged();
    } catch (error) {
      showToast(error instanceof Error ? error.message : tr('Could not mark the message sent.'), { kind: 'error' });
    } finally {
      setBusy(false);
    }
  }

  /** Undo of one "I sent it", run at most once from the toast or the drawer. */
  function undoer(undo: MessageSentResult['undo']) {
    let done = false;
    return () => {
      if (done) {
        return;
      }
      done = true;
      setPendingUndo(null);
      undoMessageSent(token, message.id, undo)
        .then(() => {
          setAnnouncement(tr('Undone. The message is a draft again.'));
          showToast(tr('Undone. The message is a draft again.'), { kind: 'info' });
          onChanged();
        })
        .catch((error: unknown) => showToast(error instanceof Error ? error.message : tr('Could not undo.'), { kind: 'error' }));
    };
  }

  return (
    <div className="send-actions" role="group" aria-label={tr('Send this message')}>
      <Button variant="secondary" startIcon={<Copy size={ICON_SIZE.control} aria-hidden />} onClick={() => void copy()}>{tr('Copy message')}</Button>
      {href && (
        // The user's own email app opens with To, Subject and Body filled; nothing is sent by VMS.
        <MuiButton variant="outlined" color="secondary" size="small" href={href} startIcon={<Mail size={ICON_SIZE.control} aria-hidden />}>
          {tr('Open in email')}
        </MuiButton>
      )}
      {email && !href && <span className="field-hint">{tr('This message is too long to open in email. Copy it instead.')}</span>}
      {message.status === 'DRAFT' && !message.archived && (
        <Button startIcon={<Send size={ICON_SIZE.control} aria-hidden />} disabled={busy} onClick={() => void sent()}>{tr('I sent it')}</Button>
      )}
      {pendingUndo && <Button variant="text" onClick={pendingUndo}>{tr('Undo')}</Button>}
      <span style={SCREEN_READER_ONLY} role="status">{announcement}</span>
    </div>
  );
}
