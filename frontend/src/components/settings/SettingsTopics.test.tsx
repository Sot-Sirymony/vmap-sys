import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SettingsTopics, type SettingsTopic } from './SettingsTopics';
import { useTopicDirty } from './topicDirty';

function Typed() {
  const [value, setValue] = useState('');
  useTopicDirty(value !== '');
  return <input aria-label="Code" value={value} onChange={(event) => setValue(event.target.value)} />;
}

const TOPICS: SettingsTopic[] = [
  { id: 'first', label: 'First', present: 'One', content: <Typed /> },
  { id: 'second', label: 'Second', content: <p>Second content</p> },
];

const open = (address: string) => render(
  <MemoryRouter initialEntries={[address]}>
    <SettingsTopics label="Topics" topics={TOPICS} aliases={{ old: 'second' }} />
  </MemoryRouter>,
);

describe('SettingsTopics (V105 FR-105-18 to FR-105-23, FR-105-31)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('opens the first topic on a computer and shows each present choice', () => {
    open('/s');
    expect(screen.getByRole('region', { name: 'First' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /First\s*One/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByText('Second content')).not.toBeInTheDocument();
  });

  it('opens the topic the address names, also by another name', () => {
    open('/s#old');
    expect(screen.getByText('Second content')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Code' })).not.toBeInTheDocument();
  });

  it('asks before typed text is left, and stays when the answer is no', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    open('/s');
    await userEvent.type(screen.getByRole('textbox', { name: 'Code' }), 'abc');
    await userEvent.click(screen.getByRole('link', { name: 'Second' }));
    expect(screen.getByRole('textbox', { name: 'Code' })).toHaveValue('abc');
    await userEvent.click(screen.getByRole('link', { name: 'Second' }));
    expect(screen.getByText('Second content')).toBeInTheDocument();
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('shows only the list on a phone, and Back returns to it', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true, media: query, onchange: null, addEventListener: () => undefined, removeEventListener: () => undefined,
      addListener: () => undefined, removeListener: () => undefined, dispatchEvent: () => false,
    }));
    open('/s');
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Second' }));
    expect(screen.getByText('Second content')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Topics' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('navigation', { name: 'Topics' })).toBeInTheDocument();
  });
});
