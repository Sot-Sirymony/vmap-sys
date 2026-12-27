import { Link as RouterLink, useSearchParams } from 'react-router';
import { offered } from '../utils/visibility';
import { FormEvent, useEffect, useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { listDreams } from '../api/dreamApi';
import { archiveReview, createReview, listReviews, permanentlyDeleteReview, restoreReview, updateReview } from '../api/reviewApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { BulkArchiveAction } from '../components/common/BulkArchiveAction';
import { CrudModalForm } from '../components/common/CrudModalForm';
import { CrudPageErrors } from '../components/common/CrudPageErrors';
import { DataTable, type DataTableColumn } from '../components/common/DataTable';
import { FilterPanel } from '../components/common/FilterPanel';
import { FilterSelect, optionsFromEntities, optionsFromLabels } from '../components/common/FilterSelect';
import { Field } from '../components/common/Field';
import { Input } from '../components/common/Input';
import { Loading } from '../components/common/Loading';
import { RowActionsMenu } from '../components/common/RowActionsMenu';
import { SearchBar } from '../components/common/SearchBar';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { StatusBadge } from '../components/common/StatusBadge';
import { Textarea } from '../components/common/Textarea';
import { DueReviewsCard } from '../components/reviews/DueReviewsCard';
import { reviewTime, reviewTimeOrder, topThreeWords, usefulLine } from '../components/reviews/reviewTime';
import { WhichPage } from '../components/reviews/WhichPage';
import { useGuidedReviews } from '../components/reviews/useGuidedReviews';
import { useAuth } from '../context/AuthContext';
import { useCrudEntity } from '../hooks/useCrudEntity';
import { tr } from '../i18n/translate';
import type { DueReview, Dream, Review, ReviewRequest, ReviewType, VisionArea } from '../types/vision';
import { reviewTypeLabels } from '../utils/enumLabels';
import { matchesSearch } from '../utils/search';
import { letterRankFilterOptions } from '../utils/sortRank';
import { PageSection } from './PageSection';

/** V81: weekly and monthly reviews are written in their guided reviews; this form writes the other two types. */
type FormType = Extract<ReviewType, 'DAILY' | 'QUARTERLY'>;
const FORM_TYPES: FormType[] = ['DAILY', 'QUARTERLY'];

// FR-16.3: guided questions per review type, shown alongside the form.
const REVIEW_GUIDES: Record<FormType, string[]> = {
  DAILY: [
    'What moved forward today?',
    'What is delayed or blocked?',
    'What is the single next action for tomorrow?',
  ],
  QUARTERLY: [
    'Are these still the right vision areas?',
    'What worked and what failed this quarter?',
    'What changes for next quarter?',
  ],
};

const REVIEW_TYPES = ['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY'];

// datetime-local input value format, seconds included: "YYYY-MM-DDTHH:mm:ss",
// from local getters so the picker shows the user's own wall-clock time.
function nowForDateTimeInput(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function optionalNumber(value: string) {
  return value ? Number(value) : undefined;
}

/**
 * V81 (FR-81-24, D-81-6): every review of every type, with filters, archive
 * and restore. `?type=` starts the list filtered to one type, as the review
 * pages' "Past reviews" link does.
 */
export function ReviewsHistoryPage() {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const crud = useCrudEntity<Review, ReviewRequest>({
    token,
    entityLabel: 'reviews',
    list: listReviews,
    create: createReview,
    update: updateReview,
    archive: archiveReview,
    permanentlyDelete: permanentlyDeleteReview,
    restore: restoreReview,
    undoableArchive: true,
  });
  const [visionAreas, setVisionAreas] = useState<VisionArea[]>([]);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [creating, setCreating] = useState(false);
  const [reviewType, setReviewType] = useState<FormType>('DAILY');
  const [reviewDate, setReviewDate] = useState(nowForDateTimeInput());
  const [letterRank, setLetterRank] = useState('');
  const [relatedVisionAreaId, setRelatedVisionAreaId] = useState('');
  const [relatedDreamId, setRelatedDreamId] = useState('');
  const [summary, setSummary] = useState('');
  const [completedTasks, setCompletedTasks] = useState('');
  const [blockedTasks, setBlockedTasks] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [nextActions, setNextActions] = useState('');
  // FR-59.3: never stored on the Review, so it always starts blank, also on edit.
  const [gratitudeNote, setGratitudeNote] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const requestedType = searchParams.get('type') ?? '';
  const [filterReviewType, setFilterReviewType] = useState(REVIEW_TYPES.includes(requestedType) ? requestedType : '');
  const [filterLetterRank, setFilterLetterRank] = useState('');
  const [filterVisionAreaId, setFilterVisionAreaId] = useState('');
  const [filterDreamId, setFilterDreamId] = useState('');
  const guided = useGuidedReviews({ token, reviews: crud.items, dreams, onSaved: () => void crud.reload() });

  useEffect(() => {
    if (!token) {
      return;
    }
    void crud.reload();
    void Promise.all([listVisionAreas(token), listDreams(token)]).then(([areaData, dreamData]) => {
      setVisionAreas(areaData);
      setDreams(dreamData);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function clearForm() {
    setReviewType('DAILY');
    setReviewDate(nowForDateTimeInput());
    setLetterRank('');
    setRelatedVisionAreaId('');
    setRelatedDreamId('');
    setSummary('');
    setCompletedTasks('');
    setBlockedTasks('');
    setLessonsLearned('');
    setNextActions('');
    setGratitudeNote('');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const success = await crud.save({
      reviewType,
      reviewDate,
      letterRank: letterRank || undefined,
      relatedVisionAreaId: optionalNumber(relatedVisionAreaId),
      relatedDreamId: optionalNumber(relatedDreamId),
      summary,
      completedTasks,
      blockedTasks,
      lessonsLearned,
      nextActions,
      gratitudeNote: gratitudeNote.trim() || undefined,
    });
    if (success) {
      clearForm();
    }
    return success;
  }

  function startEdit(review: Review) {
    if (guided.open(review)) {
      return;
    }
    crud.startEdit(review.id);
    setReviewType(review.reviewType as FormType);
    setReviewDate(review.reviewDate);
    setLetterRank(review.letterRank ?? '');
    setRelatedVisionAreaId(review.relatedVisionAreaId ? String(review.relatedVisionAreaId) : '');
    setRelatedDreamId(review.relatedDreamId ? String(review.relatedDreamId) : '');
    setSummary(review.summary ?? '');
    setCompletedTasks(review.completedTasks ?? '');
    setBlockedTasks(review.blockedTasks ?? '');
    setLessonsLearned(review.lessonsLearned ?? '');
    setNextActions(review.nextActions ?? '');
    setGratitudeNote('');
  }

  // V108 (FR-108-12): Change on the reading view opens the form here, for each type its own.
  const editParam = searchParams.get('edit');
  useEffect(() => {
    if (!editParam || crud.loading) return;
    const review = crud.items.find((item) => String(item.id) === editParam);
    if (!review) return;
    startEdit(review);
    setSearchParams((current) => {
      current.delete('edit');
      return current;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editParam, crud.items, crud.loading]);

  function cancelEdit() {
    crud.cancelEdit();
    clearForm();
  }

  /** DC-FR-50: a due weekly or monthly review opens its guided review; another type opens the form with its dream. */
  function startDueReview(review: DueReview) {
    if (guided.startDue(review)) {
      return;
    }
    clearForm();
    setReviewType(review.reviewType as FormType);
    setRelatedDreamId(String(review.dreamId));
    const dream = dreams.find((item) => item.id === review.dreamId);
    setRelatedVisionAreaId(dream ? String(dream.visionAreaId) : '');
    setCreating(true);
  }

  const filteredReviews = crud.items.filter((review) => {
    if (filterReviewType && review.reviewType !== filterReviewType) {
      return false;
    }
    if (filterLetterRank && review.letterRank !== filterLetterRank) {
      return false;
    }
    if (filterVisionAreaId && String(review.relatedVisionAreaId ?? '') !== filterVisionAreaId) {
      return false;
    }
    if (filterDreamId && String(review.relatedDreamId ?? '') !== filterDreamId) {
      return false;
    }
    return matchesSearch(
      searchTerm,
      reviewTypeLabels[review.reviewType],
      review.reviewDate,
      review.summary,
      review.completedTasks,
      review.delayedTasks,
      review.blockedTasks,
      review.lessonsLearned,
      review.nextActions,
    );
  });

  const hasFilters = Boolean(searchTerm || filterReviewType || filterLetterRank || filterVisionAreaId || filterDreamId);
  // V99 (FR-99-23): with nothing to filter, the explanation comes first.
  const nothingYet = !crud.loading && crud.items.length === 0 && !hasFilters;
  // FR-57.4-style: only letters actually in use are offered.
  const letterRankOptions = letterRankFilterOptions(crud.items);

  const columns: DataTableColumn<Review>[] = [
    {
      key: 'reviewType',
      label: tr('Type'),
      sortValue: (review) => reviewTypeLabels[review.reviewType],
      render: (review) => <StatusBadge status={review.reviewType} />,
    },
    // V108 (FR-108-10, FR-108-12): the time the review is about, which opens it: to read, or to finish.
    {
      key: 'reviewDate',
      label: tr('Time reviewed'),
      sortValue: reviewTimeOrder,
      render: (review) => (review.draft && !review.archived
        ? <Link component="button" type="button" onClick={() => startEdit(review)}>{reviewTime(review)}</Link>
        : <Link component={RouterLink} to={`/reviews/${review.id}`}>{reviewTime(review)}</Link>),
    },
    {
      key: 'letterRank',
      label: tr('Rank'),
      sortValue: (review) => review.letterRank ?? '',
      render: (review) => review.letterRank ?? '—',
    },
    {
      key: 'summary',
      label: tr('Summary'),
      sortValue: usefulLine,
      render: (review) => [usefulLine(review), topThreeWords(review)].filter(Boolean).join(' · ') || '-',
    },
    {
      key: 'diligence',
      label: tr('Diligence'),
      sortValue: (review) => review.diligenceClearVision != null,
      render: (review) => {
        if (review.diligenceClearVision == null) {
          return '-';
        }
        return review.diligenceScorePercent != null ? tr('Done ({percent}%)', { percent: review.diligenceScorePercent }) : tr('Done');
      },
    },
    {
      key: 'status',
      label: tr('Status'),
      sortValue: (review) => review.archived,
      render: (review) => (review.draft && !review.archived
        ? <span>{tr('Unfinished')}</span>
        : <StatusBadge status={review.archived ? 'ARCHIVED' : 'ACTIVE'} />),
    },
    {
      key: 'actions',
      label: tr('Action'),
      className: 'row-actions',
      render: (review) => (
        <RowActionsMenu
          onEdit={() => startEdit(review)}
          onArchive={() => crud.archive(review.id)}
          onRestore={() => crud.restore(review.id)}
          onDeletePermanently={() => crud.permanentlyDelete(review.id)}
          archived={review.archived}
          label={tr('Review actions')}
        />
      ),
    },
  ];

  const formDreams = relatedVisionAreaId
    ? dreams.filter((dream) => String(dream.visionAreaId) === relatedVisionAreaId)
    : dreams;

  function handleVisionAreaChange(nextAreaId: string) {
    setRelatedVisionAreaId(nextAreaId);
    if (nextAreaId && relatedDreamId) {
      const selectedDream = dreams.find((dream) => String(dream.id) === relatedDreamId);
      if (selectedDream && String(selectedDream.visionAreaId) !== nextAreaId) {
        setRelatedDreamId('');
      }
    }
  }

  const formFields = (
    <>
      <Field name="reviewType">
        {tr('Type')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': 'Type' }} value={reviewType} disabled={crud.editingId !== null}
            onChange={(event) => setReviewType(event.target.value as FormType)}>
            {FORM_TYPES.map((value) => (
              <MenuItem value={value} key={value}>{reviewTypeLabels[value]}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <span className="field-hint">{tr('Weekly and monthly reviews are written on their own pages, from the sidebar.')}</span>
      </Field>
      <Field name="reviewDate">
        {tr('Date')}
        <Input type="datetime-local" step={1} value={reviewDate} onChange={(event) => setReviewDate(event.target.value)} required />
      </Field>
      <Field name="letterRank">
        {tr('Rank')}
        <Input
          value={letterRank}
          onChange={(event) => setLetterRank(event.target.value.slice(-1).toUpperCase().replace(/[^A-Z]/, ''))}
          placeholder={tr('e.g. A')}
          maxLength={1}
        />
        <span className="field-hint">
          Optional. A, B, C… — assigned after listing everything. Ties are fine; nothing enforces a unique order.
        </span>
      </Field>
      <Field name="relatedVisionAreaId">
        {tr('Vision Area')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': 'Vision Area' }} displayEmpty value={relatedVisionAreaId} onChange={(event) => handleVisionAreaChange(event.target.value)}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {offered(visionAreas, relatedVisionAreaId).map((area) => <MenuItem value={String(area.id)} key={area.id}>{area.name}</MenuItem>)}
          </Select>
        </FormControl>
      </Field>
      <Field name="relatedDreamId">
        {tr('Dream')}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': 'Dream' }} displayEmpty value={relatedDreamId} onChange={(event) => setRelatedDreamId(event.target.value)}>
            <MenuItem value="">{tr('None')}</MenuItem>
            {offered(formDreams, relatedDreamId).map((dream) => <MenuItem value={String(dream.id)} key={dream.id}>{dream.title}</MenuItem>)}
          </Select>
        </FormControl>
      </Field>
      <div className="field-full coaching-panel">
        <strong>{reviewTypeLabels[reviewType]} review questions</strong>
        <ul>
          {REVIEW_GUIDES[reviewType].map((question) => (
            <li key={question}><span aria-hidden="true">-</span> {question}</li>
          ))}
        </ul>
      </div>
      <Field name="summary" className="field-full">
        {tr('Summary')}
        <Textarea value={summary} onChange={(event) => setSummary(event.target.value)} />
      </Field>
      <Field name="completedTasks" className="field-full">
        {tr('Completed Tasks')}
        <Textarea value={completedTasks} onChange={(event) => setCompletedTasks(event.target.value)} />
      </Field>
      <Field name="blockedTasks" className="field-full">
        {tr('Blocked Tasks')}
        <Textarea value={blockedTasks} onChange={(event) => setBlockedTasks(event.target.value)} />
      </Field>
      <Field name="lessonsLearned" className="field-full">
        {tr('Lessons Learned')}
        <Textarea value={lessonsLearned} onChange={(event) => setLessonsLearned(event.target.value)} />
      </Field>
      <Field name="nextActions" className="field-full">
        {tr('Next Actions')}
        <Textarea value={nextActions} onChange={(event) => setNextActions(event.target.value)} />
      </Field>
      <Field name="gratitudeNote" className="field-full">
        {tr('What\'s something you\'re grateful for this period?')}
        <Textarea value={gratitudeNote} onChange={(event) => setGratitudeNote(event.target.value)} />
        <span className="field-hint">
          Optional. Answering logs it to your gratitude list; leaving it blank changes nothing about this review.
        </span>
      </Field>
    </>
  );

  return (
    <PageSection title={tr('Past reviews')} subtitle={tr('Every review you have written, of every type.')}>
      <WhichPage />
      {token && <DueReviewsCard token={token} refreshKey={crud.items} onStart={startDueReview} />}
      {guided.dialogs}
      <CrudModalForm
        creating={creating}
        onCreatingChange={setCreating}
        editing={crud.editingId !== null}
        createLabel={tr('Create review')}
        editTitle="Edit Review"
        form={crud.form}
        onSubmit={handleSubmit}
        onCancelEdit={cancelEdit}
      >
        {formFields}
      </CrudModalForm>
      {crud.loading && <Loading variant="table" />}
      <CrudPageErrors crud={crud} />
      <FilterPanel activeCount={[searchTerm, filterReviewType, filterLetterRank, filterVisionAreaId, filterDreamId].filter(Boolean).length} emptyList={nothingYet}>
        <SearchBar value={searchTerm} onChange={setSearchTerm} entityLabel="reviews" />
        <FilterSelect
          label={tr('Review Type')}
          value={filterReviewType}
          onChange={setFilterReviewType}
          options={optionsFromLabels(reviewTypeLabels)}
        />
        {letterRankOptions.length > 0 && (
          <FilterSelect
            label={tr('Rank')}
            value={filterLetterRank}
            onChange={setFilterLetterRank}
            options={letterRankOptions}
          />
        )}
        <FilterSelect
          label={tr('Vision Area')}
          value={filterVisionAreaId}
          onChange={setFilterVisionAreaId}
          options={optionsFromEntities(visionAreas, (area) => area.name)}
        />
        <FilterSelect
          label={tr('Dream')}
          value={filterDreamId}
          onChange={setFilterDreamId}
          options={optionsFromEntities(dreams, (dream) => dream.title)}
        />
        <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />
      </FilterPanel>
      <Card>
        <CardContent>
          <DataTable
            rows={filteredReviews}
            columns={columns}
            emptyMessage={hasFilters ? tr('No reviews match these filters.') : tr('No reviews yet.')}
            pageResetKey={`${searchTerm}|${filterReviewType}|${filterLetterRank}|${filterVisionAreaId}|${filterDreamId}`}
            defaultSortKey="reviewDate"
            defaultSortDirection="desc"
            rowClassName={(review) => (review.archived ? 'row-archived says-archived' : '')}
            selection={{
              selectedIds,
              onChange: setSelectedIds,
              rowLabel: (review) => tr('{type} review {date}', { type: reviewTypeLabels[review.reviewType], date: reviewTime(review) }),
              actions: (
                <BulkArchiveAction
                  selectedIds={selectedIds}
                  onSelectionChange={setSelectedIds}
                  items={crud.items}
                  entityLabel={tr('reviews')} singularLabel={tr('review')}
                  onArchive={crud.archiveMany}
                  onRestore={crud.restoreMany}
                  onDeletePermanently={crud.permanentlyDeleteMany}
                />
              ),
            }}
          />
        </CardContent>
      </Card>
      {nothingYet && <ShowArchivedToggle checked={crud.showArchived} onToggle={crud.toggleShowArchived} />}
    </PageSection>
  );
}
