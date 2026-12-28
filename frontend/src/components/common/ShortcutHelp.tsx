import { Modal } from './Modal';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import { GO_TARGETS, goName } from '../layout/goShortcuts';
import { tr } from '../../i18n/translate';
import { setSingleKeys, useSingleKeys } from '../../utils/singleKeys';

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
  { keys: 'Alt + ↑ / ↓', action: tr('Move the focused row or card up or down') },
  { keys: 'Esc', action: tr('Close the drawer, menu or dialog') },
  { keys: '↑ ↓ → ← · Enter · N', action: tr('Vision Map: move, expand, rename, add child') },
];

/** FR-29 acceptance: every shortcut is discoverable in-app. */
export function ShortcutHelp({ onClose }: { onClose: () => void }) {
  const singleKeys = useSingleKeys();
  return (
    <Modal title={tr('Keyboard shortcuts')} onClose={onClose}>
      {/* V116 (FR-116-27): for people who speak to their computer, or press keys by mistake. */}
      <FormControlLabel sx={{ minHeight: 44 }} label={tr('Single-letter keys')}
        control={<Switch checked={singleKeys} onChange={(event) => setSingleKeys(event.target.checked)} slotProps={{ input: { 'aria-describedby': 'single-keys-hint' } }} />} />
      <p className="field-hint" id="single-keys-hint">
        {tr('Turned off, a letter or sign pressed alone does nothing. Keys with Ctrl or Alt, the arrow keys and Enter go on working. Open this list again from Search (Ctrl/⌘ + K). Kept on this device.')}
      </p>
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
