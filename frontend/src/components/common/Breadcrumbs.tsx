import { Fragment } from 'react';
import { Link, useNavigate } from 'react-router';

export type Crumb = {
  label: string;
  /** Omit for the current/terminal segment, which renders as plain text. */
  to?: string;
  /** V104 (FR-104-23): carried with the link. */
  state?: unknown;
  /** V104: the page before this one is the target, so the link goes Back and keeps the person's place. */
  back?: boolean;
};

/**
 * FR-23.1 ancestry breadcrumb: `Career › Become a researcher › Learn AI
 * tools`, each segment navigating to that entity's context. Rendered as a
 * caption-size line under titles or in table cells.
 */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  const navigate = useNavigate();
  const shown = crumbs.filter((crumb) => crumb.label);
  if (shown.length === 0) {
    return null;
  }
  return (
    <span className="crumbs">
      {shown.map((crumb, index) => (
        <Fragment key={`${crumb.label}-${index}`}>
          {index > 0 && <span aria-hidden="true" className="crumbs-sep">›</span>}
          {crumb.to ? (
            <Link to={crumb.to} state={crumb.state}
              onClick={crumb.back ? (event) => { event.preventDefault(); void navigate(-1); } : undefined}>
              {crumb.label}
            </Link>
          ) : <span>{crumb.label}</span>}
        </Fragment>
      ))}
    </span>
  );
}
