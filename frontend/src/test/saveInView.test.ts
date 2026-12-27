import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * V99 (FR-99-01): the save button of every form in a dialog stays in view. A
 * dialog puts its buttons in the window's own bar (`footer`, `DialogActions` or
 * `CrudModalForm`) or gives them the class `dialog-actions`, which keeps them
 * at the bottom edge while the fields scroll.
 */
const ROOT = resolve(__dirname, '..');
const files = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.tsx') && !file.includes('.test.'));

/** Their form stands on the page itself; the dialogs in the same file only ask to confirm or show a preview. */
const FORM_ON_THE_PAGE = ['components/today/HabitsBlock.tsx', 'components/vision-map/PlanShareCard.tsx', 'pages/StrengthsPage.tsx'];

const keepsButtonsInView = (source: string) => /dialog-actions|\bfooter=|<DialogActions\b/.test(source);

describe('Save in view (FR-99-01)', () => {
  it('every file with a dialog and a submit button keeps the buttons in view', () => {
    const missing = files.filter((file) => {
      if (FORM_ON_THE_PAGE.includes(file)) return false;
      const source = readFileSync(resolve(ROOT, file), 'utf8');
      return /<(Modal|Dialog)\b/.test(source) && /type="submit"/.test(source) && !keepsButtonsInView(source);
    });
    expect(missing).toEqual([]);
  });

  it.each(['components/forms/HelperForm.tsx', 'components/strengths/StrengthItemForm.tsx'])('%s, shown inside a dialog, does too', (file) => {
    expect(keepsButtonsInView(readFileSync(resolve(ROOT, file), 'utf8'))).toBe(true);
  });
});
