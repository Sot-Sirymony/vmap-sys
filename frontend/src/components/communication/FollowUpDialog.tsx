import { useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import { createFollowUpDraft, markMessageSent, updateCommunicationMessage } from '../../api/communicationApi';
import { tr, translate } from '../../i18n/translate';
import { useMessageLanguage } from '../../hooks/useMessageLanguage';
import { followUpTemplate } from '../../utils/messageTemplates';
import { MessageLanguageSwitch } from '../common/MessageLanguageSwitch';
import type { CommunicationMessage } from '../../types/vision';
import { requestFrom } from '../../utils/messageRequest';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import { SendButtons } from '../support/SendButtons';
import { useSentUndo } from '../support/useSentUndo';

export type FollowUpOf = { messageId: number; who: string; email?: string | null; about: string; subject: string; messageBody: string };

/**
 * V106 (FR-106-14): a follow-up to a sent message. It is saved when the person saves it, copies it or marks it as
 * sent, and not before, so closing it leaves no draft behind.
 */
export function FollowUpDialog({ token, of, onClose, onOpenMessage, onChanged }: Readonly<{
  token: string;
  of: FollowUpOf;
  onClose: () => void;
  onOpenMessage: (message: CommunicationMessage) => void;
  onChanged: () => void;
}>) {
  const [subject, setSubject] = useState(of.subject);
  const [body, setBody] = useState(of.messageBody);
  const [busy, setBusy] = useState(false);
  const { language, choose } = useMessageLanguage();
  const [left, setLeft] = useState(false);
  const [error, setError] = useState('');
  const saved = useRef<CommunicationMessage | null>(null);
  const offerSentUndo = useSentUndo(token, onChanged);

  /** Saves the draft, or writes the latest text into the one already saved. */
  async function save(): Promise<CommunicationMessage> {
    if (!saved.current) {
      saved.current = await createFollowUpDraft(token, of.messageId, { subject, messageBody: body });
    } else if (saved.current.subject !== subject || saved.current.messageBody !== body) {
      saved.current = await updateCommunicationMessage(token, saved.current.id,
        requestFrom({ ...saved.current, subject, messageBody: body }, 'DRAFT'));
    }
    return saved.current;
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : tr('Could not write the follow-up.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={tr('Follow up with {name}', { name: of.who || tr('them') })} onClose={onClose} locked={busy}>
      <div className="form-grid">
        <MessageLanguageSwitch value={language} edited={subject !== of.subject || body !== of.messageBody}
          onChange={(next, rewrite) => {
            void choose(next).then(() => {
              if (!rewrite) return;
              setSubject(translate(next, 'Following up on {subject}', { subject: of.about }));
              setBody(followUpTemplate(of.who, of.about, '', next));
            });
          }} />
        <label className="field-full">
          {tr('Subject')}
          <Input value={subject} maxLength={220} onChange={(event) => setSubject(event.target.value)} />
        </label>
        <label className="field-full">
          {tr('Message')}
          <Textarea value={body} maxLength={6000} onChange={(event) => setBody(event.target.value)} />
        </label>
        {left && <Alert severity="success" className="field-full">{tr('Send it, then press Mark as sent.')}</Alert>}
        {error && <Alert severity="error" className="field-full">{error}</Alert>}
        <div className="field-full row-actions dialog-actions">
          <Button disabled={busy || !body.trim()} onClick={() => void run(async () => {
            const message = await save();
            const result = await markMessageSent(token, message.id);
            offerSentUndo(message.id, result);
            onChanged();
            onClose();
          })}>{tr('Mark as sent')}</Button>
          <SendButtons subject={subject} body={body} email={of.email} onError={setError}
            onLeft={() => void run(async () => { await save(); setLeft(true); onChanged(); })} />
          <Button variant="secondary" disabled={busy} onClick={() => void run(async () => {
            const message = await save();
            onClose();
            onChanged();
            onOpenMessage(message);
          })}>{tr('Save as draft')}</Button>
          <Button variant="text" onClick={onClose}>{tr('Cancel')}</Button>
        </div>
      </div>
    </Modal>
  );
}
