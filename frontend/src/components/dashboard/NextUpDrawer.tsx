import { usePlanRecordDrawer } from '../record-detail/usePlanRecordDrawer';

/**
 * V89 (FR-89-07): the record drawer behind a Next up row on a phone, with the
 * task's full title, code and path. Loaded only when a row is opened, so the
 * Dashboard itself stays as light as it was.
 */
export default function NextUpDrawer({ onChanged }: Readonly<{ onChanged: () => void }>) {
  return usePlanRecordDrawer(onChanged).drawer;
}
