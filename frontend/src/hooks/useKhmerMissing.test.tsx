import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadKhmerTexts } from '../i18n/khmerTexts';
import { khmerCouldNotLoad } from '../i18n/translate';
import { renderPage } from '../test/render';
import { browser } from '../utils/release';
import { useKhmerMissing } from './useKhmerMissing';

vi.mock('../i18n/khmerTexts', async (original) => ({ ...await original<typeof import('../i18n/khmerTexts')>(), loadKhmerTexts: vi.fn(async () => undefined) }));
vi.mock('../i18n/translate', async (original) => ({ ...await original<typeof import('../i18n/translate')>(), khmerCouldNotLoad: vi.fn(() => true) }));

const MESSAGE = 'មិនអាចផ្ទុកអត្ថបទខ្មែរបានទេ ដូច្នេះ Vision Map បានបើកជាភាសាអង់គ្លេស។';

function App() {
  useKhmerMissing();
  return <p>Page</p>;
}

/** V100 (FR-100-14). */
describe('useKhmerMissing', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('says it in Khmer; Try again says it again, or opens the page in Khmer once the texts are there', async () => {
    const reload = vi.spyOn(browser, 'reload').mockImplementation(() => undefined);
    renderPage(<App />);
    expect(screen.getByText(MESSAGE)).toBeInTheDocument();
    vi.mocked(loadKhmerTexts).mockRejectedValueOnce(new Error('gone'));
    await userEvent.click(screen.getByRole('button', { name: 'ព្យាយាមម្តងទៀត' }));
    expect(await screen.findByText(MESSAGE)).toBeInTheDocument();
    expect(reload).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'ព្យាយាមម្តងទៀត' }));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  });

  it('says nothing when the texts are there', () => {
    vi.mocked(khmerCouldNotLoad).mockReturnValueOnce(false);
    renderPage(<App />);
    expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument();
  });
});
