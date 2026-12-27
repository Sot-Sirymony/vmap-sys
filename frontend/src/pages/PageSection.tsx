import { tr } from '../i18n/translate';
import { useFormLayer } from '../components/common/Modal';
import type { ReactNode } from 'react';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Plus } from 'lucide-react';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ICON_SIZE } from '../design/sizes';

type PageSectionProps = {
  title: string;
  subtitle: string;
  /** V78 (FR-78-05): the page's count chips, on the subtitle's line so the list starts higher. */
  summary?: ReactNode;
  /** Primary page action(s), right-aligned in the title row (FR-20.2 page template). */
  actions?: ReactNode;
  /**
   * V86 (FR-86-07, D-86-4): the page's one primary "Create …" action. A solid button on
   * wide screens; on a phone a 44 px + beside the title that keeps the label for screen readers.
   */
  createAction?: { label: string; onClick: () => void; disabled?: boolean; secondary?: boolean };
  /** V86 (FR-86-12): small icon actions that sit beside the title on a phone, such as Customise Today. */
  titleActions?: ReactNode;
  /** V86 (FR-86-07): a compact head on a phone (no subtitle), for the list pages. */
  phoneCompact?: boolean;
  /** BRD 102.2: replaces the title row, and must hold the page's one <h1>. */
  head?: ReactNode;
  children?: ReactNode;
};

// The standard page anatomy: exactly one <h1> per page (axe
// `page-has-heading-one`), subtitle under it, primary action in the title row.
export function PageSection({ title, subtitle, summary, actions, createAction, titleActions, phoneCompact = false, head, children }: PageSectionProps) {
  const isPhone = useMediaQuery('(max-width:599.95px)');
  // V121: shown only for its windows.
  const inWindow = useFormLayer() !== null;
  if (inWindow) return <>{children}</>;
  const create = createAction && (isPhone ? (
    <Tooltip title={createAction.label}>
      <span>
        <IconButton className="page-create-plus" color="primary" aria-label={createAction.label} onClick={createAction.onClick} disabled={createAction.disabled}>
          <Plus size={ICON_SIZE.bar} />
        </IconButton>
      </span>
    </Tooltip>
  ) : (
    <Button type="button" variant={createAction.secondary ? 'secondary' : undefined} onClick={createAction.onClick} disabled={createAction.disabled}>{createAction.label}</Button>
  ));
  return (
    <section className={`page-section${phoneCompact ? ' page-section--phone-compact' : ''}`}>
      {head ?? (
        <div className="page-heading">
          <div>
            {isPhone && (create || titleActions)
              ? <div className="page-heading-title-row"><h1>{title}</h1><div className="page-heading-title-actions">{titleActions}{create}</div></div>
              : <h1>{title}</h1>}
            {summary ? (
              <div className="page-heading-summary">
                <p className="text-sm text-muted-foreground">{subtitle}</p>
                {summary}
              </div>
            ) : <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          {(actions || (!isPhone && (create || titleActions))) && (
            <div className="page-heading-actions">{actions}{!isPhone && titleActions}{!isPhone && create}</div>
          )}
        </div>
      )}
      {children ?? <EmptyState>{tr('Nothing here yet.')}</EmptyState>}
    </section>
  );
}
