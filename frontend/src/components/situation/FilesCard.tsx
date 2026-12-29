import { useCallback, useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { deleteSituationFile, downloadSituationFile, listSituationFiles, uploadSituationFile } from '../../api/situationApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { formatDate } from '../../i18n/formatDate';
import { useI18n } from '../../i18n/I18nContext';
import { tr } from '../../i18n/translate';
import type { CurrentSituation, SituationFile, SituationFileKind } from '../../types/situation';
import { saveBlob } from '../../utils/saveBlob';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { FormError } from '../common/FormError';
import { LoadFailed } from '../common/LoadFailed';
import { ReadDialog } from './ReadDialog';

const KINDS: Record<SituationFileKind, string> = { RESUME: tr('Resume'), COVER_LETTER: tr('Cover letter') };
const MAX_BYTES = 5 * 1024 * 1024;

type FilesCardProps = { token: string; situation: CurrentSituation; onSaved: (situation: CurrentSituation) => void };

/** V134 (FR-134-09 to 13): the kept resume and cover letter. The page is as useful without them. */
export function FilesCard({ token, situation, onSaved }: Readonly<FilesCardProps>) {
  const { t } = useI18n();
  const [files, setFiles] = useState<SituationFile[]>([]);
  const [failed, setFailed] = useState(false);
  const [reading, setReading] = useState<{ kind: SituationFileKind; file: SituationFile | null } | null>(null);
  const [deleting, setDeleting] = useState<SituationFile | null>(null);

  const load = useCallback(async () => {
    try {
      setFiles(await listSituationFiles(token));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card component="section" aria-label={t('Resume and cover letter')}>
      <CardContent>
        <Typography variant="h6" component="h2">{t('Resume and cover letter')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {t('Optional. Word (.docx) or PDF, at most 5 MB. Your files are encrypted, and only you can open them.')}
        </Typography>
        {failed ? <LoadFailed text={t('Your files could not be loaded.')} onRetry={() => void load()} /> : (
          <Stack spacing={3}>
            {(Object.keys(KINDS) as SituationFileKind[]).map((kind) => (
              <FileKind key={kind} token={token} kind={kind} files={files.filter((file) => file.kind === kind)} onChanged={setFiles}
                onRead={(file) => setReading({ kind, file })} onDelete={setDeleting} />
            ))}
          </Stack>
        )}
      </CardContent>
      {reading && <ReadDialog token={token} kind={reading.kind} file={reading.file} situation={situation} onSaved={onSaved} onClose={() => setReading(null)} />}
      {deleting && (
        <ConfirmDialog danger title={t('Delete this file for good?')} confirmLabel={t('Delete for good')} busyLabel={t('Deleting…')}
          message={t('{name} cannot be brought back. The facts you took from it stay. Backups of the database may hold a copy until they expire.', { name: deleting.fileName })}
          onConfirm={async () => {
            await deleteSituationFile(token, deleting.id);
            setFiles((current) => current.filter((file) => file.id !== deleting.id));
          }}
          onClose={() => setDeleting(null)} />
      )}
    </Card>
  );
}

type FileKindProps = {
  token: string;
  kind: SituationFileKind;
  files: SituationFile[];
  onChanged: (files: SituationFile[]) => void;
  onRead: (file: SituationFile | null) => void;
  onDelete: (file: SituationFile) => void;
};

function FileKind({ token, kind, files, onChanged, onRead, onDelete }: Readonly<FileKindProps>) {
  const { t } = useI18n();
  const chooser = useRef<HTMLInputElement>(null);
  const action = useDialogAction({ keepsText: false });
  const name = t(KINDS[kind]);
  const present = files.find((file) => file.latest);

  async function upload(file: File | undefined) {
    if (chooser.current) chooser.current.value = '';
    if (!file) return;
    await action.run(async () => {
      // Said here at once, instead of after the whole file was sent.
      if (file.size > MAX_BYTES) throw new Error(t('This file is larger than 5 MB.'));
      onChanged(await uploadSituationFile(token, kind, file));
    }, t('The file could not be uploaded.'));
  }

  const download = (file: SituationFile) => action.run(async () => saveBlob(await downloadSituationFile(token, file.id), file.fileName),
    t('The file could not be downloaded.'));

  return (
    <Box role="group" aria-label={name}>
      <Typography variant="subtitle2" component="h3">{name}</Typography>
      {files.map((file) => (
        <Box key={file.id} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, my: 1 }}>
          <Typography variant="body2" sx={{ flex: '1 1 200px', minWidth: 0, overflowWrap: 'anywhere' }}>
            {file.fileName}{' '}
            <Typography variant="caption" color="text.secondary" component="span">
              {file.latest ? t('Added on {date}', { date: formatDate(new Date(file.uploadedAt)) })
                : t('Earlier version, added on {date}', { date: formatDate(new Date(file.uploadedAt)) })}
            </Typography>
          </Typography>
          {file.latest && file.type === 'DOCX' && <Button variant="secondary" onClick={() => onRead(file)}>{t('Read it for me')}</Button>}
          <Button variant="text" aria-label={t('Download {name}', { name: file.fileName })} disabled={action.running} onClick={() => void download(file)}>{t('Download')}</Button>
          <Button variant="dangerOutline" aria-label={t('Delete {name}', { name: file.fileName })} onClick={() => onDelete(file)}>{t('Delete')}</Button>
        </Box>
      ))}
      {present?.type === 'PDF' && (
        <Typography variant="body2" color="text.secondary">{t('The words of a PDF cannot be read reliably. To have it read, open it, copy the text and paste it.')}</Typography>
      )}
      <FormError failure={action.failure} slow={action.slow} />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
        <input ref={chooser} type="file" hidden accept=".docx,.pdf" data-testid={`file-${kind}`} onChange={(event) => void upload(event.target.files?.[0])} />
        <Button variant="secondary" busy={action.running} aria-label={present ? t('Replace: {name}', { name }) : t('Upload: {name}', { name })}
          onClick={() => chooser.current?.click()}>{present ? t('Replace') : t('Upload')}</Button>
        <Button variant="text" aria-label={t('Paste the text: {name}', { name })} onClick={() => onRead(null)}>{t('Paste the text')}</Button>
      </Box>
    </Box>
  );
}
