import { useFormLayer } from '../in-place/formLayer';
import type { ReactNode } from 'react';
import { PageSection } from '../../pages/PageSection';

/**
 * V80 (FR-80-11): a page that can also be a section of "Who can help". On its own it has its title and add
 * button; as a section the "Who can help" page has them, so the section shows only its content.
 */
export function SectionShell({ embedded, title, subtitle, actions, children }: Readonly<{
  embedded: boolean;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  children: ReactNode;
}>) {
  const inWindow = useFormLayer() !== null;
  if (inWindow) return <>{children}</>;
  if (embedded) {
    return <div className="who-can-help-section">{children}</div>;
  }
  return <PageSection title={title} subtitle={subtitle} actions={actions}>{children}</PageSection>;
}
