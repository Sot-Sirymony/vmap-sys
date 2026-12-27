import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { NewPasswordFields } from './NewPasswordFields';

function Form({ tried = false }: Readonly<{ tried?: boolean }>) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  return (
    <NewPasswordFields tried={tried}
      password={{ id: 'one', label: 'Password', name: 'password', value: password, onChange: setPassword }}
      confirm={{ id: 'two', label: 'Confirm password', name: 'confirmPassword', value: confirm, onChange: setConfirm }} />
  );
}

describe('NewPasswordFields (V114 FR-114-17, FR-114-18)', () => {
  it('reads out the rules with the first field, before anything is typed', () => {
    render(<Form />);
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Use at least 8 characters. Common passwords, your email address and the app\'s name are not accepted.');
  });

  it('says a difference at the second field when the person leaves it, until it is gone', async () => {
    render(<Form />);
    const second = screen.getByLabelText('Confirm password');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.type(second, 'Password12');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('The passwords do not match.');
    expect(second).toHaveAttribute('aria-invalid', 'true');
    expect(second).toHaveAccessibleDescription('The passwords do not match.');

    await userEvent.type(second, '3');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(second).not.toHaveAttribute('aria-invalid');
  });

  it('says it too when the form was sent from inside the field', async () => {
    render(<Form tried />);
    await userEvent.type(screen.getByLabelText('Confirm password'), 'Password12');
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('has an eye on both fields', async () => {
    render(<Form />);
    for (const eye of screen.getAllByRole('button', { name: 'Show password' })) await userEvent.click(eye);
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('type', 'text');
  });
});
