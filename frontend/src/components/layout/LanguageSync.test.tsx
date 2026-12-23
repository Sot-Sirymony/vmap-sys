import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveAccountLanguage } from '../../api/accountApi';
import { markLanguageChosen } from '../../i18n/languageChoice';
import { LANGUAGE_STORAGE_KEY } from '../../i18n/translate';
import { renderPage } from '../../test/render';
import { LanguageSync } from './LanguageSync';

vi.mock('../../api/accountApi', () => ({ saveAccountLanguage: vi.fn() }));

const save = vi.mocked(saveAccountLanguage);

describe('LanguageSync (FR-87-01)', () => {
  beforeEach(() => {
    localStorage.clear();
    save.mockReset().mockResolvedValue(undefined);
  });

  it('sends nothing while no language was chosen', async () => {
    renderPage(<LanguageSync />);
    await Promise.resolve();
    expect(save).not.toHaveBeenCalled();
  });

  it('sends a choice from before V87 once, without replacing a newer one', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'km');
    const first = renderPage(<LanguageSync />);
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.any(String), 'km', true));
    await waitFor(() => expect(localStorage.getItem('vms.languageSaved')).toMatch(/:km$/));
    first.unmount();
    renderPage(<LanguageSync />);
    await Promise.resolve();
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('tries a new choice again at the next visit when saving failed', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');
    markLanguageChosen();
    save.mockRejectedValueOnce(new Error('offline'));
    const first = renderPage(<LanguageSync />);
    await waitFor(() => expect(save).toHaveBeenCalledWith(expect.any(String), 'en', false));
    first.unmount();
    renderPage(<LanguageSync />);
    await waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(localStorage.getItem('vms.languagePending')).toBeNull());
  });
});
