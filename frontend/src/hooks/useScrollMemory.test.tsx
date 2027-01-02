import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate, type NavigateFunction } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useScrollMemory } from './useScrollMemory';

let go: NavigateFunction;

function List() {
  useScrollMemory();
  go = useNavigate();
  return <div data-testid="table" data-keep-list="goals">List</div>;
}

function Other() {
  go = useNavigate();
  return <p>Other</p>;
}

function scrollTo(top: number) {
  Object.defineProperty(window, 'scrollY', { value: top, configurable: true });
  fireEvent.scroll(window);
}

const pageHeight = (height: number) => Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true });

describe('useScrollMemory (FR-98-08)', () => {
  const moved = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    moved.mockClear();
    vi.stubGlobal('scrollTo', moved);
    pageHeight(0);
    scrollTo(0);
    render(
      <MemoryRouter initialEntries={['/list']}>
        <Routes>
          <Route path="/list" element={<List />} />
          <Route path="*" element={<Other />} />
        </Routes>
      </MemoryRouter>,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document.documentElement, 'scrollHeight');
    Reflect.deleteProperty(window, 'scrollY');
  });

  function leaveAndComeBack() {
    scrollTo(640);
    act(() => void go('/record'));
    scrollTo(0);
    act(() => void go(-1));
  }

  it('goes back to the place once the list is long enough', () => {
    leaveAndComeBack();
    act(() => vi.advanceTimersByTime(300));
    expect(moved).not.toHaveBeenCalled();
    pageHeight(3000);
    act(() => vi.advanceTimersByTime(50));
    expect(moved).toHaveBeenCalledExactlyOnceWith(0, 640);
  });

  it('leaves the page alone when the person has begun to scroll', () => {
    leaveAndComeBack();
    fireEvent.wheel(window);
    pageHeight(3000);
    act(() => vi.advanceTimersByTime(500));
    expect(moved).not.toHaveBeenCalled();
  });

  it('goes as far as a list that became shorter allows', () => {
    leaveAndComeBack();
    pageHeight(window.innerHeight + 200);
    act(() => vi.advanceTimersByTime(4100));
    expect(moved).toHaveBeenCalledExactlyOnceWith(0, 200);
  });

  it('opens a list from a link at its top', () => {
    scrollTo(640);
    act(() => void go('/record'));
    pageHeight(3000);
    act(() => void go('/list'));
    act(() => vi.advanceTimersByTime(500));
    expect(moved).not.toHaveBeenCalled();
  });

  describe('a table that scrolls by itself', () => {
    const scrollTable = (top: number) => {
      const table = screen.getByTestId('table');
      table.scrollTop = top;
      fireEvent.scroll(table);
    };
    const rows = (height: number) => Object.defineProperty(screen.getByTestId('table'), 'scrollHeight', { value: height, configurable: true });
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    const leaveTableAndComeBack = () => {
      scrollTable(225);
      act(() => void go('/record'));
      act(() => void go(-1));
    };

    it('is where it was once its rows are there, and the page is not moved for it', () => {
      leaveTableAndComeBack();
      wait(300);
      expect(screen.getByTestId('table').scrollTop).toBe(0);
      rows(800);
      wait(50);
      expect(screen.getByTestId('table').scrollTop).toBe(225);
      expect(moved).not.toHaveBeenCalled();
    });

    it('keeps its place under the new address after a filter', () => {
      scrollTable(225);
      act(() => void go('/list?status=ACTIVE'));
      act(() => void go('/record'));
      act(() => void go(-1));
      rows(800);
      wait(50);
      expect(screen.getByTestId('table').scrollTop).toBe(225);
    });

    it('is left alone when the person has begun to scroll, and when the page is opened from a link', () => {
      leaveTableAndComeBack();
      fireEvent.wheel(window);
      rows(800);
      wait(500);
      expect(screen.getByTestId('table').scrollTop).toBe(0);
      scrollTable(225);
      act(() => void go('/record'));
      act(() => void go('/list'));
      rows(800);
      wait(500);
      expect(screen.getByTestId('table').scrollTop).toBe(0);
    });
  });
});
