import { useState } from 'react';
import { tr } from '../../i18n/translate';
import { AuthField } from '../common/AuthField';

/** Matches the backend's @Size(min = 8) on a new password. */
const MIN_PASSWORD_LENGTH = 8;

type Field = { id: string; label: string; name: string; value: string; onChange: (value: string) => void };

/**
 * V114 (FR-114-17, FR-114-18): a new password on Create account, New password and Invitation. The rules stand there
 * before typing (PasswordPolicy on the server decides), both fields have the eye, and a difference shows at the second
 * field as soon as the person leaves it.
 */
export function NewPasswordFields({ password, confirm, tried }: Readonly<{
  password: Field;
  confirm: Field;
  /** The form was sent with two different passwords. */
  tried: boolean;
}>) {
  const [left, setLeft] = useState(false);
  const different = (left || tried) && confirm.value !== '' && confirm.value !== password.value;
  return (
    <>
      <AuthField {...password} autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} revealable required
        hint={tr('Use at least 8 characters. Common passwords, your email address and the app\'s name are not accepted.')} />
      <AuthField {...confirm} autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} revealable required
        onBlur={() => setLeft(true)} problem={different ? tr('The passwords do not match.') : undefined} />
    </>
  );
}

