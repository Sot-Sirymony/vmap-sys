import { Modal } from './Modal';
import { GO_TARGETS, goName } from '../layout/goShortcuts';
import { tr } from '../../i18n/translate';

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: 'Ctrl/⌘ + K', action: tr('Open the command palette') },
  ...Object.entries(GO_TARGETS).map(([key, target]) => ({ keys: `g then ${key}`, action: tr('Go to {page}', { page: tr(goName(target)) }) })),
  { keys: '[', action: tr('Collapse or expand the sidebar') },
  { keys: 'n', action: tr('New record on the current page') },
  { keys: '/', action: tr('Focus the page search') },
  { keys: '?', action: tr('Show this list') },
  { keys: 'j / k', action: tr('Move to the next or previous row or card') },
  { keys: 'Enter · o', action: tr('Open the focused row or card') },
  { keys: 'x', action: tr('Select or clear the focused row') },
  { keys: 's · p · d', action: tr('Change the status, priority or date of the focused row or card') },
  { keys: 'u', action: tr('Undo the newest change') },
  { keys: 'Esc', action: tr('Close the drawer, menu or dialog') },
  { keys: '↑ ↓ → ← · Enter · N', action: tr('Vision Map: move, expand, rename, add child') },
];

/** FR-29 acceptance: every shortcut is discoverable in-app. */
export function ShortcutHelp({ onClose }: { onClose: () => void }) {
  return (
    <Modal title={tr('Keyboard shortcuts')} onClose={onClose}>
      <table className="shortcut-table">
        <tbody>
          {SHORTCUTS.map((shortcut) => (
            <tr key={shortcut.keys}>
              <td><kbd>{shortcut.keys}</kbd></td>
              <td>{shortcut.action}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}
