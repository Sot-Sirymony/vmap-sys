import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../../api/authApi';
import * as securityAccessApi from '../../api/securityAccessApi';
import { getUiTextOverrides } from '../../api/uiTextApi';
import { resetOfferedSignInMethods } from '../../hooks/useOfferedSignInMethods';
import { I18nProvider, useI18n } from '../../i18n/I18nContext';
import * as khmerTexts from '../../i18n/khmerTexts';
import { languageToSave } from '../../i18n/languageChoice';
import { LANGUAGE_STORAGE_KEY, setCurrentLanguage, setOverrides } from '../../i18n/translate';
import { RegisterPage } from '../../pages/RegisterPage';
import { renderPage } from '../../test/render';

vi.mock('../../api/authApi');
vi.mock('../../api/securityAccessApi');
vi.mock('../../api/uiTextApi');

/** App.tsx draws the open page again when the language changes; so does this. */
function OpenPage() {
  useI18n();
  return <RegisterPage />;
}

const open = () => renderPage(<I18nProvider><OpenPage /></I18nProvider>, { route: '/register?code=ABCD2345', path: '/register' });
const field = (id: string) => document.querySelector<HTMLInputElement>(`#${id}`)!;

describe('LanguageSwitch (V114 FR-114-01, FR-114-02)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(getUiTextOverrides).mockResolvedValue({});
    vi.mocked(securityAccessApi.getOfferedSignInMethods).mockResolvedValue({ password: true, google: false });
    resetOfferedSignInMethods();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    setCurrentLanguage('en');
    setOverrides({});
  });

  it('changes the page at once and keeps what is typed, but no password', async () => {
    open();
    expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'ខ្មែរ' })).toHaveAttribute('lang', 'km');
    await userEvent.type(field('register-name'), 'Sok Dara');
    await userEvent.type(field('register-email'), 'dara@example.com');
    await userEvent.type(field('register-password'), 'Password123');
    await userEvent.type(field('register-confirm-password'), 'Password123');
    // The Khmer texts an admin changed arrive after the press; the form stays.
    vi.mocked(getUiTextOverrides).mockResolvedValue({ 'Full name': 'ឈ្មោះ' });

    await userEvent.click(screen.getByRole('button', { name: 'ខ្មែរ' }));

    expect(await screen.findByText('មានគណនីរួចហើយ?')).toBeInTheDocument();
    await waitFor(() => expect(document.documentElement.lang).toBe('km'));
    expect(await screen.findByText('ឈ្មោះ')).toBeInTheDocument();
    expect(field('register-name').value).toBe('Sok Dara');
    expect(field('register-email').value).toBe('dara@example.com');
    expect(field('register-join-code').value).toBe('ABCD2345');
    expect(field('register-password').value).toBe('');
    expect(field('register-confirm-password').value).toBe('');
    // A press is a choice: it goes to the account after sign-in.
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('km');
    expect(languageToSave(7)).toEqual({ language: 'km', onlyIfNone: false });
    expect(screen.getByRole('button', { name: 'ខ្មែរ' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows a problem in the language the page has now', async () => {
    vi.mocked(authApi.register).mockRejectedValue(new Error('Email is already registered.'));
    open();
    await userEvent.type(field('register-name'), 'Sok Dara');
    await userEvent.type(field('register-email'), 'dara@example.com');
    await userEvent.type(field('register-password'), 'Password123');
    await userEvent.type(field('register-confirm-password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered.');

    await userEvent.click(screen.getByRole('button', { name: 'ខ្មែរ' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('អ៊ីមែលនេះមានគណនីរួចហើយ។');
  });

  it('stays in English and says so when the Khmer texts cannot be loaded', async () => {
    vi.spyOn(khmerTexts, 'loadKhmerTexts').mockRejectedValue(new TypeError('Failed to fetch'));
    open();
    await userEvent.click(screen.getByRole('button', { name: 'ខ្មែរ' }));
    const said = await screen.findByRole('alert');
    expect(said).toHaveAttribute('lang', 'km');
    expect(said).toHaveTextContent('មិនអាចផ្ទុកអត្ថបទខ្មែរបានទេ');
    expect(screen.getByText('Already have an account?')).toBeInTheDocument();
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
  });
});
