import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Typography from '@mui/material/Typography';
import type { RefObject } from 'react';
import { tr } from '../../i18n/translate';
import type { ExcelImportCheck, ExistingRows, ImportOutcome } from '../../types/vision';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { ImportRemarks } from './ImportRemarks';

/** "Tasks: 1 to add, 3 already in your plan", for the sheets that have rows. */
function countLines({ toAddBySheet, alreadyThereBySheet }: ImportOutcome) {
  return Object.keys(toAddBySheet).filter((sheet) => toAddBySheet[sheet] || alreadyThereBySheet[sheet]).map((sheet) => {
    const parts = [
      toAddBySheet[sheet] ? tr('{count} to add', { count: toAddBySheet[sheet] }) : '',
      alreadyThereBySheet[sheet] ? tr('{count} already in your plan', { count: alreadyThereBySheet[sheet] }) : '',
    ];
    return `${tr(sheet)}: ${parts.filter(Boolean).join(', ')}`;
  });
}

type Props = Readonly<{
  check: ExcelImportCheck;
  fileName: string;
  existing: ExistingRows;
  onExisting: (existing: ExistingRows) => void;
  onAdd: () => void;
  onCancel: () => void;
  /** V110 (FR-110-09): opens the file window again, offered when this file has nothing to add. */
  onChooseAnother: () => void;
  adding: boolean;
  error: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
}>;

/** V108 (FR-108-31, FR-110-07 to FR-110-09): what a file would add, before anything is added. */
export function ImportCheckCard({ check, fileName, existing, onExisting, onAdd, onCancel, onChooseAnother, adding, error, headingRef }: Props) {
  const outcome = existing === 'ADD' ? check.addAgain : check.leaveOut;
  const there = check.leaveOut.alreadyThere;
  return (
    <Card component="section" aria-labelledby="import-check">
      <CardContent sx={{ display: 'grid', gap: 2 }}>
        <Box>
          <Typography id="import-check" variant="h6" component="h2" ref={headingRef} tabIndex={-1}>{tr('What this file adds')}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{fileName}</Typography>
        </Box>
        <div role="status">
          <Typography variant="body1">
            {outcome.toAdd > 0 ? tr('{count} records will be added.', { count: outcome.toAdd }) : tr('This file has nothing to add.')}
            {outcome.skipped > 0 && ` ${tr('{count} rows will be skipped.', { count: outcome.skipped })}`}
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {countLines(outcome).map((line) => <li key={line}>{line}</li>)}
          </Box>
        </div>
        {there > 0 && (
          <FormControl>
            <FormLabel id="import-existing">{tr('{count} rows are already in your plan, with the same title in the same place.', { count: there })}</FormLabel>
            <RadioGroup aria-labelledby="import-existing" value={existing} onChange={(event) => onExisting(event.target.value as ExistingRows)}>
              <FormControlLabel value="LEAVE_OUT" control={<Radio />} label={tr('Leave them out')} disabled={adding} />
              <FormControlLabel value="ADD" control={<Radio />} label={tr('Add them again')} disabled={adding} />
            </RadioGroup>
            <Typography variant="body2" color="text.secondary">
              {existing === 'ADD' ? tr('You then have them twice.') : tr('New rows below them go under the records you have.')}
            </Typography>
          </FormControl>
        )}
        {outcome.toAdd > 0 && <Typography variant="body2">{tr('Nothing you already have is changed.')}</Typography>}
        <ImportRemarks title={tr('Skipped, and why')} remarks={outcome.problems} />
        <ImportRemarks title={tr('Good to know')} remarks={outcome.remarks} />
        {error && <ErrorMessage message={error} tryAgain onRetry={onAdd} />}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {outcome.toAdd > 0 ? <Button onClick={onAdd} busy={adding}>{tr('Add {count} records', { count: outcome.toAdd })}</Button>
            : <Button variant="secondary" onClick={onChooseAnother}>{tr('Choose another file')}</Button>}
          <Button variant="secondary" onClick={onCancel} disabled={adding}>{tr('Cancel')}</Button>
        </Box>
      </CardContent>
    </Card>
  );
}
