import MuiButton from '@mui/material/Button';
import { Copy, Mail, Share2 } from 'lucide-react';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { Button } from '../common/Button';
import { mailtoLink, messageText } from './mailto';

/**
 * V106 (FR-106-23, FR-106-24): the ways a message leaves VMS: copy, the person's own email app, and the device's
 * Share window where there is one. None of them marks it as sent; only the person says that (BR-106-2).
 */
export function SendButtons({ subject, body, email, onLeft, onError }: Readonly<{
  subject: string;
  body: string;
  email?: string | null;
  /** The message left by one of the ways. */
  onLeft: (way: 'copy' | 'email' | 'share') => void;
  onError: (text: string) => void;
}>) {
  const address = email?.trim() ?? '';
  const href = address && body.trim() ? mailtoLink(address, subject, body) : null;
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const empty = !body.trim();

  async function copy() {
    try {
      await navigator.clipboard.writeText(messageText(subject, body));
      onLeft('copy');
    } catch {
      onError(tr('Unable to copy. Select the message and copy it yourself.'));
    }
  }

  async function share() {
    try {
      await navigator.share({ title: subject || undefined, text: body });
      onLeft('share');
    } catch (error) {
      // Closing the Share window is not a failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        onError(tr('Could not share. Copy the message instead.'));
      }
    }
  }

  return (
    <>
      <Button variant="secondary" disabled={empty} startIcon={<Copy size={ICON_SIZE.control} aria-hidden />} onClick={() => void copy()}>
        {tr('Copy message')}
      </Button>
      {href && (
        <MuiButton variant="outlined" color="secondary" size="small" href={href} onClick={() => onLeft('email')}
          startIcon={<Mail size={ICON_SIZE.control} aria-hidden />}>
          {tr('Open in email')}
        </MuiButton>
      )}
      {canShare && (
        <Button variant="secondary" disabled={empty} startIcon={<Share2 size={ICON_SIZE.control} aria-hidden />} onClick={() => void share()}>
          {tr('Share')}
        </Button>
      )}
    </>
  );
}
