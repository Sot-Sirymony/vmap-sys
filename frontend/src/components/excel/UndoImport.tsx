import { useState } from 'react';
import Typography from '@mui/material/Typography';
import { listUndoableImports, undoImport } from '../../api/excelApi';
import { tr } from '../../i18n/translate';
import type { UndoableImport } from '../../types/vision';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';

/**
 * V108 (FR-108-33, FR-110-10): Undo of one import. It only archives, so it asks
 * nothing, unless something was added under these records since: that goes too.
 */
export function UndoImport({ token, id, fileName, onUndone }: Readonly<{ token: string; id: number; fileName: string; onUndone: () => void }>) {
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<UndoableImport | null>(null);
  const [error, setError] = useState('');

  async function undo() {
    setBusy(true);
    setError('');
    try {
      // Counted now: something may have been added since this page was opened.
      const current = (await listUndoableImports(token)).find((item) => item.id === id);
      if (current && current.addedSince > 0) {
        setAsking(current);
        return;
      }
      await undoImport(token, id, false);
      onUndone();
    } catch (undoError) {
      setError(undoError instanceof Error ? tr(undoError.message) : tr('Unable to undo the import.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="secondary" onClick={() => void undo()} busy={busy} aria-label={tr('Undo the import of {file}', { file: fileName })}>{tr('Undo')}</Button>
      {error && <Typography variant="body2" color="error" role="alert">{error}</Typography>}
      {asking && (
        <ConfirmDialog
          title={tr('Undo this import?')}
          message={tr('You added {count} items under these records since. They go to the archive too, and you can restore them there.', { count: asking.addedSince })}
          confirmLabel={tr('Undo the import')}
          onConfirm={async () => {
            await undoImport(token, id, true);
            onUndone();
          }}
          onClose={() => setAsking(null)}
        />
      )}
    </>
  );
}
