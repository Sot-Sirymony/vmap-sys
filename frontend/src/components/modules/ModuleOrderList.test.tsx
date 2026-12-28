import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ModuleContent } from '../../types/vision';
import { ModuleOrderList } from './ModuleOrderList';

const modules = [1, 2, 3].map((number) => ({ number, title: `Module ${number}`, translated: true }) as ModuleContent);

describe('ModuleOrderList', () => {
  it('moves a module one place with the arrow keys on its handle, and stops at either end', () => {
    const onOrder = vi.fn();
    render(<ModuleOrderList modules={modules} language="en" selectedNumber={1} orderChanged={false} busy={false}
      onSelect={vi.fn()} onOrder={onOrder} onSave={vi.fn()} onDiscard={vi.fn()} />);
    const handles = screen.getAllByRole('button', { name: 'Drag to reorder, or press the up and down arrow keys' });

    fireEvent.keyDown(handles[0], { key: 'ArrowUp' });
    fireEvent.keyDown(handles[2], { key: 'ArrowDown' });
    expect(onOrder).not.toHaveBeenCalled();

    fireEvent.keyDown(handles[0], { key: 'ArrowDown' });
    expect(onOrder).toHaveBeenLastCalledWith([2, 1, 3]);
    expect(screen.getByRole('status')).toHaveTextContent('Module 1 is now in place 2.');
    fireEvent.keyDown(handles[2], { key: 'ArrowUp' });
    expect(onOrder).toHaveBeenLastCalledWith([1, 3, 2]);
  });
});
