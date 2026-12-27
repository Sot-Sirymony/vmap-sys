import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { searchInsights } from '../api/insightApi';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { optionsFromLabels } from '../components/common/FilterSelect';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { useListAddress } from '../hooks/useListAddress';
import type { Insight, InsightKind } from '../types/vision';
import { PageSection } from './PageSection';
import { tr } from '../i18n/translate';
import { shortDate } from '../i18n/formatDate';
import { oneOf } from '../utils/listFilters';

const KIND_LABELS: Record<InsightKind, string> = {
  LESSON_LEARNED: 'Lesson learned',
  ROOT_CAUSE: 'Root cause',
  CREATIVE_ALTERNATIVES: 'Creative alternatives',
};

function titleCase(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : value;
}

// Where the insight came from, and where to click back to for editing (FR-36.3).
function sourceLabel(insight: Insight): string {
  if (insight.source === 'REVIEW') {
    return tr('{type} review', { type: tr(titleCase(insight.sourceTitle)) });
  }
  return tr('Obstacle: {title}', { title: insight.sourceTitle });
}

/** V110 (FR-110-03, FR-110-04): the review or the obstacle itself, not the list it is in. */
function sourceLink(insight: Insight): string {
  return insight.source === 'REVIEW' ? `/reviews/${insight.sourceId}` : `/obstacles?open=${insight.sourceId}&openKind=obstacle`;
}

/**
 * FR-36.1: the Insight Library. A read-only, searchable view over the lessons
 * the user has already captured in reviews and obstacles — every card links
 * back to its source record for editing. It never authors anything.
 * V110 (FR-110-25): the toolbar and the memory of every other list.
 */
export function InsightsPage() {
  const { token } = useAuth();
  const list = useListAddress({ kind: oneOf(KIND_LABELS) });
  const search = list.settledSearch;
  const [insights, setInsights] = useState<Insight[] | null>(null);
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!token) return undefined;
    // FR-110-26: a slower answer to an earlier search is dropped.
    let live = true;
    searchInsights(token, search)
      .then((data) => {
        if (!live) return;
        setInsights(data);
        setError('');
      })
      .catch((failure: unknown) => live && setError(failure instanceof Error ? tr(failure.message) : tr('Unable to load insights.')));
    return () => {
      live = false;
    };
  }, [token, search, tries]);

  const { kind } = list.filters;
  const shown = (insights ?? []).filter((insight) => !kind || insight.kind === kind);
  const nothingYet = insights?.length === 0 && !list.hasFilters;

  return (
    <PageSection
      title={tr('Insights')}
      subtitle={tr('Search the lessons you\'ve already captured — reused instead of relearned.')}
    >
      <ListToolbar list={list} entityLabel="insights" emptyList={nothingYet} results={insights ? shown.length : undefined}
        filters={[{ key: 'kind', label: tr('Kind'), kind: 'choice', options: optionsFromLabels(KIND_LABELS).map((option) => ({ ...option, label: tr(option.label) })) }]} />

      {error && <ErrorMessage message={error} tryAgain onRetry={() => setTries((count) => count + 1)} />}
      {!insights && !error && <Loading variant="cards" rows={4} />}

      {insights && shown.length === 0 && (
        <EmptyState>
          {list.hasFilters
            ? tr('No insights match your search.')
            : tr('No lessons captured yet. Your review lessons and obstacle root causes will collect here.')}
        </EmptyState>
      )}

      {shown.length > 0 && (
        <>
          {/* The toolbar reads the number out; here it is for the eye. */}
          <Typography variant="body2" color="text.secondary" aria-hidden="true">
            {shown.length === 1 ? tr('1 result') : tr('{count} results', { count: shown.length })}
          </Typography>
          <Stack spacing={1.5}>
            {shown.map((insight, index) => (
              <Card key={`${insight.source}-${insight.sourceId}-${insight.kind}-${index}`}>
                <CardContent>
                  <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                    <Chip size="small" label={tr(KIND_LABELS[insight.kind])} sx={{ fontWeight: 700 }} />
                    <Typography
                      component={Link}
                      to={sourceLink(insight)}
                      variant="body2"
                      sx={{ color: 'primary.main', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                    >
                      {sourceLabel(insight)}
                    </Typography>
                    {insight.date && (
                      <Typography variant="caption" color="text.secondary">· {shortDate(insight.date)}</Typography>
                    )}
                  </Stack>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>{insight.content}</Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </>
      )}
    </PageSection>
  );
}
