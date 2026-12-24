import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiError } from '../api/apiClient';
import { refusedFields } from '../test/dialogErrors';
import { toFailure } from '../utils/formErrors';
import { interfaceText } from './khmerV71.test';
import { km } from './km';
import { setCurrentLanguage, tr } from './translate';

/** V94 (NFR-94-07, AC-94-16): every new string of the dialog errors in Khmer. */
const CHANGED = [
  'components/common/BulkArchiveAction.tsx',
  'components/common/ConfirmDialog.tsx',
  'components/common/ErrorMessage.tsx',
  'components/common/FormError.tsx',
  'components/plan-builder/UndoLastAdd.tsx',
  'components/report/FinaliseCheckDialog.tsx',
  'components/today/TodayRow.tsx',
  'components/vision-map/tree/TreeSelectionBar.tsx',
  'pages/SavedReportPage.tsx',
  'utils/bulkResult.ts',
  'utils/formErrors.ts',
];

/** Said through a map, so the source reader above does not find them. */
const MAPPED = [
  'Unable to load {items}.', 'Unable to save {items}.', 'Unable to archive {items}.', 'Unable to restore {items}.',
  'Unable to delete {items}.', 'Title', 'Name', 'Owner', 'Description', 'Due Date', 'Start Date', 'Target Date',
  'Moonshot vision', 'Blocker Reason', 'Next Action', 'Rank',
];

afterEach(() => setCurrentLanguage('en'));

describe('V94 Khmer entries (NFR-94-07)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the mapped strings', () => {
    expect(MAPPED.filter((text) => !(text in km))).toEqual([]);
  });

  it('shows a refused field and a refused date in Khmer', () => {
    setCurrentLanguage('km');
    const { fields } = toFailure(refusedFields({ field: 'title', message: 'size must be between 0 and 220', rule: 'Size', max: 220 }), 'x');
    expect(fields.title).toBe('សូមប្រើមិនលើសពី 220 តួអក្សរ។');
    const refused = new ApiError("This goal's target date (2027-01-01) is earlier than one of its steps' target date (2027-03-01). Move the goal's date later, adjust the step, or switch this goal to a fixed top-down deadline.", 400);
    const { message } = toFailure(refused, 'x');
    expect(message).toContain('2027-01-01');
    expect(message).not.toContain('target date');
    expect(tr('Working...')).toBe(km['Working...']);
  });
});
