import { useNavigate } from 'react-router';
import { tr } from '../../i18n/translate';
import type { EmailSignInOffer } from '../../types/securityAccess';

/**
 * V93 (FR-93-15): the way into email sign-in on the Sign In page. Both switches
 * on: a button for everyone. Only switch 1 on: a small link for Admins. Off:
 * nothing, so Sign In looks as before.
 */
export function EmailSignInEntry({ offer, from, remember, email }: {
  offer: EmailSignInOffer | undefined;
  from: string;
  remember: boolean;
  email: string;
}) {
  const navigate = useNavigate();
  if (!offer || offer === 'OFF') return null;
  const open = () => navigate('/sign-in/email', { state: { from, remember, email } });
  if (offer === 'ADMINS') {
    return (
      <p className="auth-link" style={{ textAlign: 'center' }}>
        <button type="button" className="auth-link-button" onClick={open}>{tr('Admin: sign in by email')}</button>
      </p>
    );
  }
  return (
    <div className="auth-actions">
      <button type="button" className="auth-submit auth-submit--text" onClick={open}>{tr('Email me a sign-in link')}</button>
    </div>
  );
}
