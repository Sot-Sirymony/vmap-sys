import { useEffect, useState } from 'react';
import { MessagesSquare } from 'lucide-react';
import { listMyCoachComments } from '../../api/cohortApi';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import type { CoachComment, Dream } from '../../types/vision';
import { exactTime, relativeInstant } from '../record-detail/activityTime';
import { CommentText, RemoveComment } from '../record-detail/CommentEntry';
import { RecordNote } from '../record-detail/RecordNote';
import { RecordKeyContext } from '../record-detail/useKeptText';
import { useOwnComments } from '../record-detail/useOwnComments';

/** V139 (FR-139-02): the comments on a dream, under its fields: the person's own and the coach's, newest first. */
export function DreamComments({ token, dream, inRecord = false }: Readonly<{
  token: string;
  dream: Pick<Dream, 'id' | 'archived'>;
  /** V142: in the main column of the dream's own window, not under a form. */
  inRecord?: boolean;
}>) {
  const { comments, load, add, remove } = useOwnComments(token, 'DREAM', dream.id);
  const [fromCoach, setFromCoach] = useState<CoachComment[]>([]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let open = true;
    listMyCoachComments(token).then((all) => {
      if (open) setFromCoach(all.filter((comment) => comment.targetType === 'DREAM' && comment.targetId === dream.id));
    }).catch(() => {});
    return () => { open = false; };
  }, [token, dream.id]);

  const entries = [
    ...comments.map((comment) => ({ key: `o-${comment.id}`, at: comment.createdAt, from: tr('You'), body: comment.body, own: comment })),
    ...fromCoach.map((comment) => ({ key: `c-${comment.id}`, at: comment.createdAt, from: comment.coachName ?? tr('Your coach'), body: comment.body, own: null })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const Heading = inRecord ? 'h2' : 'h3';
  return (
    <RecordKeyContext.Provider value={`dream-${dream.id}`}>
      <section className={inRecord ? 'record-section record-activity' : 'record-form-comments'} aria-label={tr('Comments')}>
        <Heading><MessagesSquare size={ICON_SIZE.control} aria-hidden /> {tr('Comments')}</Heading>
        {entries.length === 0 ? <p className="record-empty">{tr('Nothing here yet.')}</p> : (
          <ol className="record-activity-list">
            {entries.map(({ key, at, from, body, own }) => (
              <li key={key} className="record-activity-item record-activity-item--comment">
                <div className="record-activity-body"><CommentText from={from} body={body} /></div>
                <time dateTime={at} title={exactTime(at)} className="record-activity-time">{relativeInstant(at)}</time>
                {own && !dream.archived && <RemoveComment onRemove={() => void remove(own)} />}
              </li>
            ))}
          </ol>
        )}
        {!dream.archived && <RecordNote comment onPost={add} />}
      </section>
    </RecordKeyContext.Provider>
  );
}
