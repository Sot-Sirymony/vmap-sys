import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, Navigate, useNavigate, useParams } from 'react-router';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  archiveHelper, createHelper, getHelper, listHelpers, permanentlyDeleteHelper, restoreHelper, updateHelper,
} from '../api/helperApi';
import { listPartners } from '../api/partnerApi';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { Modal } from '../components/common/Modal';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { HelperForm } from '../components/forms/HelperForm';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import type { Helper, HelperRequest, Partner } from '../types/vision';
import {
  HELPER_CATEGORIES, HELPER_KIND_LABELS, HELP_STATUS_LABELS, helperCategoryBySlug,
} from '../utils/helperCategories';
import { PageSection } from './PageSection';

type Editing = { kind: 'new' } | { kind: 'edit'; helper: Helper } | null;

/**
 * V38 (D-38-8): one page per helper category, all served by this component at
 * /helpers/{category}. Lists the category's helpers with how many open
 * obstacles each is on and how far the help has got; add, edit, archive and
 * open the obstacles a helper is on.
 */
export function HelpersPage() {
  const { category: slug } = useParams();
  const category = helperCategoryBySlug(slug);
  const { token } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [helpers, setHelpers] = useState<Helper[] | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [open, setOpen] = useState<Helper | null>(null);
  const [deleting, setDeleting] = useState<Helper | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token || !category) {
      return;
    }
    setError('');
    try {
      const page = await listHelpers(token, { category: category.type, includeArchived: showArchived, size: 500 });
      setHelpers(page.content);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : tr('Unable to load your helpers.'));
    }
  }, [token, category, showArchived]);

  useEffect(() => {
    setHelpers(null);
    setOpen(null);
    void load();
  }, [load]);

  useEffect(() => {
    if (token) {
      listPartners(token, 0, 500).then((page) => setPartners(page.content)).catch(() => setPartners([]));
    }
  }, [token]);

  if (!category) {
    return <Navigate to={`/helpers/${HELPER_CATEGORIES[0].slug}`} replace />;
  }

  async function save(request: HelperRequest) {
    if (!token) {
      return;
    }
    const saved = editing?.kind === 'edit'
      ? await updateHelper(token, editing.helper.id, request)
      : await createHelper(token, request);
    setEditing(null);
    showToast(tr('{name} was saved.', { name: saved.name }));
    if (saved.category !== category?.type) {
      // A helper moved to another category opens that category's page.
      const target = HELPER_CATEGORIES.find((item) => item.type === saved.category);
      if (target) {
        navigate(`/helpers/${target.slug}`);
        return;
      }
    }
    await load();
  }

  async function showObstacles(helper: Helper) {
    if (!token) {
      return;
    }
    if (open?.id === helper.id) {
      setOpen(null);
      return;
    }
    try {
      setOpen(await getHelper(token, helper.id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : tr('Unable to load this helper.'));
    }
  }

  async function run(action: () => Promise<void>, done: string) {
    setError('');
    try {
      await action();
      showToast(done);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : tr('Something went wrong. Please try again.'));
    }
  }

  const Icon = category.icon;

  return (
    <PageSection
      title={category.label}
      subtitle={category.hint}
      actions={<Button onClick={() => setEditing({ kind: 'new' })}>{tr('Add helper')}</Button>}
    >
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <ShowArchivedToggle checked={showArchived} onToggle={() => setShowArchived((current) => !current)} />
        </Box>
        {error && <ErrorMessage message={error} onRetry={() => void load()} />}
        {!helpers && !error && <Loading />}
        {helpers && helpers.length === 0 && (
          <EmptyState>
            <Box sx={{ display: 'grid', gap: 1, justifyItems: 'center' }}>
              <Icon size={28} aria-hidden />
              <span>{tr('No helpers here yet. Add one, or add them from an obstacle.')}</span>
            </Box>
          </EmptyState>
        )}
        {helpers?.map((helper) => (
          <Card key={helper.id} variant="outlined">
            <CardContent sx={{ display: 'grid', gap: 1 }}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600, mr: 'auto' }}>{helper.name}</Typography>
                <Chip size="small" label={HELPER_KIND_LABELS[helper.kind]} />
                {helper.archived && <Chip size="small" variant="outlined" label={tr('Archived')} />}
              </Box>
              <Typography variant="caption" color="text.secondary">
                {helper.code}
                {helper.partnerName ? ` · ${tr('Partner: {name}', { name: helper.partnerName })}` : ''}
                {helper.partnerArchived ? ` ${tr('(archived)')}` : ''}
              </Typography>
              {helper.details && <Typography variant="body2">{helper.details}</Typography>}
              {helper.linkUrl && (
                <Link href={helper.linkUrl} target="_blank" rel="noopener noreferrer" variant="body2">{helper.linkUrl}</Link>
              )}
              <Typography variant="body2" aria-label={tr('Help counts for {name}', { name: helper.name })}>
                {tr('{count} open obstacles', { count: helper.openObstacles })}
                {' · '}{HELP_STATUS_LABELS.TO_ASK}: {helper.toAsk}
                {' · '}{HELP_STATUS_LABELS.ASKED}: {helper.asked}
                {' · '}{HELP_STATUS_LABELS.HELPING}: {helper.helping}
                {' · '}{HELP_STATUS_LABELS.DONE}: {helper.done}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button variant="secondary" onClick={() => void showObstacles(helper)} aria-expanded={open?.id === helper.id}>
                  {open?.id === helper.id ? tr('Hide obstacles') : tr('Show obstacles')}
                </Button>
                {!helper.archived && <Button variant="secondary" onClick={() => setEditing({ kind: 'edit', helper })}>{tr('Edit')}</Button>}
                {helper.partnerId && !helper.archived && (
                  <Button variant="secondary" onClick={() => navigate(`/communication?${new URLSearchParams({
                    create: 'message', partnerId: String(helper.partnerId), audience: helper.name,
                  }).toString()}`)}>{tr('Write a message')}</Button>
                )}
                {helper.archived ? (
                  <>
                    <Button variant="secondary" onClick={() => void run(() => restoreHelper(token ?? '', helper.id), tr('{name} was restored.', { name: helper.name }))}>
                      {tr('Restore')}
                    </Button>
                    <Button variant="danger" onClick={() => setDeleting(helper)}>{tr('Delete permanently')}</Button>
                  </>
                ) : (
                  <Button variant="secondary" onClick={() => void run(() => archiveHelper(token ?? '', helper.id), tr('{name} was archived.', { name: helper.name }))}>
                    {tr('Archive')}
                  </Button>
                )}
              </Box>
              {open?.id === helper.id && (
                (open.obstacles ?? []).length === 0
                  ? <Typography variant="body2" color="text.secondary">{tr('Not on any obstacle yet.')}</Typography>
                  : (
                    <Box component="ul" sx={{ m: 0, pl: 2.5 }} aria-label={tr('Obstacles {name} helps with', { name: helper.name })}>
                      {(open.obstacles ?? []).map((obstacle) => (
                        <li key={obstacle.obstacleId}>
                          <Link component={RouterLink} to={`/obstacles?edit=${obstacle.obstacleId}`}>{obstacle.title}</Link>
                          {' · '}{HELP_STATUS_LABELS[obstacle.helpStatus]}
                          {obstacle.note ? ` · ${obstacle.note}` : ''}
                        </li>
                      ))}
                    </Box>
                  )
              )}
            </CardContent>
          </Card>
        ))}
      </Stack>

      {editing && (
        <Modal title={editing.kind === 'edit' ? tr('Edit helper') : tr('Add helper')} onClose={() => setEditing(null)}>
          <HelperForm helper={editing.kind === 'edit' ? editing.helper : null} category={category.type} partners={partners}
            onSave={save} onCancel={() => setEditing(null)} />
        </Modal>
      )}
      {deleting && (
        <ConfirmDialog
          title={tr('Delete {name} permanently?', { name: deleting.name })}
          message={tr('The helper is removed from every obstacle. The obstacles stay. This cannot be undone.')}
          confirmLabel={tr('Delete permanently')}
          danger
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            const doomed = deleting;
            setDeleting(null);
            void run(() => permanentlyDeleteHelper(token ?? '', doomed.id), tr('{name} was deleted.', { name: doomed.name }));
          }}
        />
      )}
    </PageSection>
  );
}
