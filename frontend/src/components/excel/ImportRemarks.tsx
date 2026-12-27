import { useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { ImportRemark } from '../../types/vision';
import { Button } from '../common/Button';

const FIRST = 10;

/** V108 (FR-108-34): "Tasks, row 5: "Title" is empty.", in the language of the person. The sheet keeps the name it has in the file. */
export function remarkText({ sheet, row, message, values }: ImportRemark) {
  const reason = tr(message, values);
  if (!sheet) return reason;
  return row ? tr('{sheet}, row {row}: {reason}', { sheet, row, reason }) : `${sheet}: ${reason}`;
}

export function ImportRemarks({ title, remarks }: Readonly<{ title: string; remarks: ImportRemark[] }>) {
  const [all, setAll] = useState(false);
  if (remarks.length === 0) return null;
  const shown = all ? remarks : remarks.slice(0, FIRST);
  return (
    <section aria-label={title}>
      <Typography variant="subtitle2" component="h3">{title}</Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5, overflowWrap: 'anywhere' }}>
        {shown.map((remark, index) => <li key={`${remark.sheet}:${remark.row}:${index}`}>{remarkText(remark)}</li>)}
      </Box>
      {!all && remarks.length > FIRST && (
        <Button variant="text" onClick={() => setAll(true)}>{tr('Show all {count}', { count: remarks.length })}</Button>
      )}
    </section>
  );
}
