import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { claimUnsaved, hasUnsavedWork, watchTyping, whileWriting } from './unsavedWork';

/** V100 (FR-100-10, BR-100-2): what stops VMS from reloading by itself. */
describe('unsaved work', () => {
  let stop: () => void;
  beforeEach(() => { stop = watchTyping(); });
  afterEach(() => {
    stop();
    document.body.replaceChildren();
  });

  function field(tag: 'input' | 'textarea', value = '') {
    const element = document.createElement(tag);
    element.value = value;
    document.body.append(element);
    return element;
  }

  function type(element: HTMLInputElement | HTMLTextAreaElement, value: string) {
    element.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    element.value = value;
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('sees typed text until it is taken back or its form is gone', () => {
    const note = field('textarea', 'Before');
    expect(hasUnsavedWork()).toBe(false);
    type(note, 'Before and after');
    expect(hasUnsavedWork()).toBe(true);
    type(note, 'Before');
    expect(hasUnsavedWork()).toBe(false);
    type(note, 'Again');
    note.remove();
    expect(hasUnsavedWork()).toBe(false);
  });

  it('counts a cleared field, a ticked box and rich text as changes', () => {
    const name = field('input', 'Dara');
    type(name, '');
    expect(hasUnsavedWork()).toBe(true);
    name.remove();

    const box = field('input') as HTMLInputElement;
    box.type = 'checkbox';
    box.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    box.checked = true;
    box.dispatchEvent(new Event('input', { bubbles: true }));
    expect(hasUnsavedWork()).toBe(true);
    box.remove();

    const rich = document.createElement('div');
    document.body.append(rich);
    rich.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    rich.textContent = 'Typed';
    rich.dispatchEvent(new Event('input', { bubbles: true }));
    expect(hasUnsavedWork()).toBe(true);
  });

  it('counts an open form in a window, even when nothing is typed yet', () => {
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.append(dialog);
    expect(hasUnsavedWork()).toBe(false);
    dialog.append(document.createElement('textarea'));
    expect(hasUnsavedWork()).toBe(true);
  });

  it('counts a save that is not answered yet, also when it fails', async () => {
    let refuse: (reason: Error) => void = () => undefined;
    const saving = whileWriting(() => new Promise((_, reject) => { refuse = reject; }));
    expect(hasUnsavedWork()).toBe(true);
    refuse(new Error('refused'));
    await expect(saving).rejects.toThrow('refused');
    expect(hasUnsavedWork()).toBe(false);
  });

  it('believes a page that says its text is not saved', () => {
    const end = claimUnsaved(() => true);
    expect(hasUnsavedWork()).toBe(true);
    end();
    expect(hasUnsavedWork()).toBe(false);
  });
});
