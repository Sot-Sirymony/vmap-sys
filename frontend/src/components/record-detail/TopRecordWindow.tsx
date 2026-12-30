import { useState, type ReactNode, type RefObject } from 'react';
import { AlignLeft, ChevronDown, Copy, Maximize2, Minimize2, MoreHorizontal, Plus, X, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import { useArchive } from '../../context/ArchiveContext';
import { useThemeSettings } from '../../context/ThemeModeContext';
import { useToast } from '../../context/ToastContext';
import { ICON_SIZE } from '../../design/sizes';
import { styleTokens } from '../../design/tokens';
import { tr } from '../../i18n/translate';
import { statusFamily } from '../../theme';
import type { Dream, Priority, VisionArea } from '../../types/vision';
import { archiveQuestion } from '../../utils/archiveTexts';
import { askServer, failureText } from '../../utils/formErrors';
import { byStepOrder } from '../../utils/taskOrder';
import { saveBlob } from '../../utils/saveBlob';
import { isInView } from '../../utils/visibility';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { HiddenBanner } from '../common/HiddenBanner';
import { Lozenge } from '../common/Lozenge';
import { PriorityBadge } from '../common/PriorityBadge';
import { RecordCode } from '../common/RecordCode';
import { StatusBadge } from '../common/StatusBadge';
import { VisibilityControl } from '../common/VisibilityControl';
import { PlaceLink } from '../in-place/PlaceLink';
import { InlineEditText } from './InlineEditText';
import { RecordFooter } from './RecordFooter';
import { RecordTheme, useRecordLook } from './RecordLook';
import type { RecordPlan } from './recordPlan';
import { RecordWay } from './RecordWay';
import { RecordKeyContext } from './useKeptText';
import type { useRecordSaving } from './useRecordSaving';
import './record-window.css';

/** What the drawer gives the window of a dream or vision area. */
export type TopRecordProps = Readonly<{
  id: number;
  token: string;
  onClose: () => void;
  onChanged?: () => void;
  kept?: RefObject<RecordPlan | null>;
  expanded: boolean;
  onExpand: () => void;
  closeGuard?: RefObject<(() => void) | null>;
}>;

export type MoreAction = { label: string; to?: string; onClick?: () => void };
/** One line of Copy details, and one value of Export as JSON. */
export type SheetLine = { key: string; label: string; value: string | null | undefined };

const KINDS = {
  dream: { plan: 'DREAM', page: '/dreams' },
  area: { plan: 'VISION_AREA', page: '/vision-areas' },
} as const;

/** What stands beside it, in the order of the lists. A hidden record opened by its address shows its hidden neighbours too. */
export function besides<T extends Dream | VisionArea>(records: T[], record: T): T[] {
  return record.archived ? [] : records.filter((item) => !item.archived && (isInView(item) || !isInView(record))).sort(byStepOrder);
}

/**
 * V142 (FR-142-01 to FR-142-04): the window of a dream or vision area, with the four areas of the window of a goal
 * (BRD 135): top bar, main column, side column of cards, and the foot with Save changes.
 */
export function TopRecordWindow({
  kind, token, record, kindLabel, icon: Icon, path, title, status, priority, saving, viewing, onViewing, more, beside, link, quickAdd, sheet,
  main, side, onArchive, onSaved, windowRef, onClose, expanded, onExpand, children,
}: Readonly<{
  kind: keyof typeof KINDS;
  token: string;
  record: Dream | VisionArea;
  kindLabel: string;
  icon: LucideIcon;
  /** What it stands under, in the top bar. */
  path?: ReactNode;
  title: { label: string; value: string; maxLength: number; onChange: (next: string) => void };
  status: { value: string; labels: Record<string, string>; options: string[]; onChange: (next: string) => void };
  priority: Priority;
  saving: Omit<ReturnType<typeof useRecordSaving>, 'draft'> & { dirty: boolean };
  /** The person's own choice to look only. */
  viewing: boolean;
  onViewing: (viewing: boolean) => void;
  more: MoreAction[];
  beside: { id: number; title: string }[];
  link: { label: string; to: string };
  quickAdd: { label: string; to: string }[];
  sheet: SheetLine[];
  main: ReactNode;
  side: ReactNode;
  onArchive: () => Promise<unknown>;
  /** Reads everything again. */
  onSaved: () => Promise<void>;
  windowRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  expanded: boolean;
  onExpand: () => void;
  children?: ReactNode;
}>) {
  const archives = useArchive();
  const { showToast } = useToast();
  const { settings, resolvedMode } = useThemeSettings();
  const look = useRecordLook();
  const [statusMenu, setStatusMenu] = useState<HTMLElement | null>(null);
  const [moreMenu, setMoreMenu] = useState<HTMLElement | null>(null);
  const [archiveAsk, setArchiveAsk] = useState<string | null>(null);
  const { id, code, archived } = record;
  const { plan: planKind, page } = KINDS[kind];
  const savedTitle = 'name' in record ? record.name : record.title;
  const locked = viewing || archived;
  const lozenges = styleTokens[settings.interfaceStyle][resolvedMode].statusShape === 'lozenge';
  const statusLabel = status.labels[status.value] ?? status.value;
  const lowerKind = kindLabel.toLowerCase();
  const refused = (caught: unknown) => showToast(failureText(caught, tr('Could not save. Please try again.')), { kind: 'error' });

  async function copy(text: string, done: string, failed: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(done);
    } catch {
      showToast(failed, { kind: 'error' });
    }
  }

  function copyLink() {
    const url = `${window.location.origin}${page}?open=${id}`;
    void copy(url, tr('Link copied.'), url);
  }

  const lines = sheet.filter((line) => line.value);
  const copyDetails = () => copy([`${code} ${title.value}`, ...lines.map((line) => `${line.label}: ${line.value}`)].join('\n'),
    tr('Details copied.'), tr('Could not copy.'));

  function exportDetails() {
    const values = { kind, code, title: title.value, ...Object.fromEntries(lines.map((line) => [line.key, line.value])) };
    saveBlob(new Blob([JSON.stringify(values, null, 2)], { type: 'application/json' }), `${code}.json`);
  }

  async function archiveNow() {
    await askServer(onArchive, tr('Unable to archive.'), { onGone: () => void onSaved() });
    archives.announceArchived({ token, items: [{ kind: planKind, id }], message: tr('Archived.'), onChanged: onSaved });
    await onSaved();
  }

  const restore = () => archives.restore({ token, items: [{ kind: planKind, id }], title: savedTitle, onChanged: onSaved }).catch(refused);
  // V102 (FR-102-09): asked about with the numbers of what is under it.
  const askArchive = () => archiveQuestion(token, planKind, { id, title: savedTitle }).then(setArchiveAsk).catch(refused);

  const actions: MoreAction[] = [
    ...more,
    ...(archived ? [] : [{ label: viewing ? tr('Edit again') : tr('Read-only view'), onClick: () => onViewing(!viewing) }]),
    { label: tr('Copy details'), onClick: () => void copyDetails() },
    { label: tr('Export as JSON'), onClick: exportDetails },
    archived ? { label: tr('Restore'), onClick: () => void restore() } : { label: tr('Archive'), onClick: () => void askArchive() },
  ];

  return (
    <RecordKeyContext.Provider value={`${kind}-${id}`}>
    <RecordTheme look={look}>
    <article ref={windowRef} className={`record-detail record-detail--drawer ${look.surface.className}`} style={look.surface.style} aria-label={`${kindLabel} ${code}`}>
      <header className="record-topbar">
        <span className="record-kind-icon"><Icon size={ICON_SIZE.control} aria-hidden /></span>
        <nav aria-label={tr('Breadcrumb')} className="record-breadcrumbs">
          <ol>
            {path && <li>{path}</li>}
            <li aria-current="page"><RecordCode code={code} /></li>
          </ol>
        </nav>
        <div className="record-actions">
          <Tooltip title={tr('Copy link')}>
            <IconButton size="small" aria-label={tr('Copy link')} onClick={copyLink}><Copy size={ICON_SIZE.control} /></IconButton>
          </Tooltip>
          <Tooltip title={expanded ? tr('Make smaller') : tr('Expand')}>
            <IconButton size="small" className="record-expand" aria-label={expanded ? tr('Make smaller') : tr('Expand')} onClick={onExpand}>
              {expanded ? <Minimize2 size={ICON_SIZE.control} /> : <Maximize2 size={ICON_SIZE.control} />}
            </IconButton>
          </Tooltip>
          <Tooltip title={tr('More actions')}>
            <IconButton size="small" aria-label={tr('More actions')} aria-haspopup="menu" onClick={(event) => setMoreMenu(event.currentTarget)}><MoreHorizontal size={ICON_SIZE.control} /></IconButton>
          </Tooltip>
          <Menu anchorEl={moreMenu} open={Boolean(moreMenu)} onClose={() => setMoreMenu(null)}>
            {actions.map(({ label, to, onClick }) => (to
              ? <MenuItem key={label} component={Link} to={to}>{label}</MenuItem>
              : <MenuItem key={label} onClick={() => { setMoreMenu(null); onClick?.(); }}>{label}</MenuItem>))}
          </Menu>
          <Tooltip title={tr('Close')}>
            <IconButton size="small" aria-label={tr('Close')} onClick={saving.leave}><X size={ICON_SIZE.control} /></IconButton>
          </Tooltip>
        </div>
      </header>

      <RecordWay kind={kind} id={id} code={code} brothers={beside} inDrawer
        link={<Link className="record-way-map" to={link.to}>{link.label}</Link>}>
        {isInView(record) && <VisibilityControl kind={planKind} record={record} onChanged={onSaved} />}
      </RecordWay>
      {!isInView(record) && <HiddenBanner kind={planKind} record={record} onChanged={onSaved} />}

      {archived && (
        <div className="record-banner" role="status">
          {tr('This {kind} is archived.', { kind: lowerKind })}
          <Button type="button" variant="secondary" onClick={() => void restore()}>{tr('Restore')}</Button>
        </div>
      )}
      {archiveAsk !== null && (
        <ConfirmDialog title={tr('Confirm archive')} message={archiveAsk} confirmLabel={tr('Archive')} busyLabel={tr('Archiving...')}
          onConfirm={archiveNow} onClose={() => setArchiveAsk(null)} />
      )}

      <div className="record-columns">
        <section className="record-main" aria-label={tr('Details of the {kind}', { kind: lowerKind })}>
          <div className="record-status">
            <span className="record-status-code"><RecordCode code={code} /></span>
            <button type="button" className="record-status-button" aria-haspopup="menu" disabled={locked}
              aria-label={tr('Status: {status}. Change status', { status: statusLabel })} onClick={(event) => setStatusMenu(event.currentTarget)}>
              {lozenges ? <Lozenge label={statusLabel} family={statusFamily(status.value)} bold mode={resolvedMode} highContrast={settings.highContrast} /> : <StatusBadge status={status.value} />}
              <ChevronDown size={ICON_SIZE.inline} aria-hidden />
            </button>
            <Menu anchorEl={statusMenu} open={Boolean(statusMenu)} onClose={() => setStatusMenu(null)}>
              {status.options.filter((option) => option !== status.value).map((option) => (
                <MenuItem key={option} onClick={() => { setStatusMenu(null); status.onChange(option); }}>{status.labels[option]}</MenuItem>
              ))}
            </Menu>
            <PriorityBadge priority={priority} flag />
          </div>
          <InlineEditText as="h1" label={title.label} value={title.value} required maxLength={title.maxLength} readOnly={locked} onChange={title.onChange} />
          {!locked && (
            <div className="record-quick-add" role="group" aria-label={tr('Add to this {kind}', { kind: lowerKind })}>
              {quickAdd.map((item) => (
                <PlaceLink key={item.label} className="record-quick-add-link" from={code} to={item.to}><Plus size={ICON_SIZE.inline} aria-hidden /> {item.label}</PlaceLink>
              ))}
            </div>
          )}
          {main}
        </section>
        <aside className="record-side" aria-label={tr('Details')}>{side}</aside>
      </div>

      {!archived && <RecordFooter dirty={saving.dirty} action={saving.action} onSave={() => void saving.saveChanges()} onCancel={saving.leave} />}
      {saving.discarding && (
        <ConfirmDialog title={tr('Discard your changes?')} message={tr('What you changed here is not saved.')} danger
          confirmLabel={tr('Discard changes')} cancelLabel={tr('Keep editing')} onConfirm={saving.discard} onClose={saving.keepEditing} />
      )}
      {children}
    </article>
    </RecordTheme>
    </RecordKeyContext.Provider>
  );
}

/** V142: a text of the main column under its own heading. */
export function RecordText({ heading, value, maxLength, readOnly, icon = false, onChange }: Readonly<{
  heading: string;
  value: string | undefined;
  maxLength: number;
  readOnly: boolean;
  /** Only the description has one, as in the window of a goal. */
  icon?: boolean;
  onChange: (next: string) => void;
}>) {
  return (
    <section className="record-section">
      <h2>{icon && <><AlignLeft size={ICON_SIZE.control} aria-hidden /> </>}{heading}</h2>
      <InlineEditText label={heading} value={value ?? ''} rows={icon ? 3 : 2} maxLength={maxLength} readOnly={readOnly}
        placeholder={tr('Add {label}', { label: heading.toLowerCase() })} onChange={onChange} />
    </section>
  );
}
