import { AiStateLine } from './AiStateLine';
import type { AiState } from './aiState';

/** AI-NFR-02, V113 (FR-113-11, FR-113-12): why the assistant itself cannot answer right now. The offer to allow AI always shows here. */
export function AiStatusNotice({ token, state, draftLimit }: Readonly<{ token: string; state: AiState; draftLimit?: number | null }>) {
  return <AiStateLine token={token} state={state} draftLimit={draftLimit} hideable={false} />;
}
