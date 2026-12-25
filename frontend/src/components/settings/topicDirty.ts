import { createContext, useContext, useEffect } from 'react';

/** V105 (FR-105-31): a setting with typed, unsaved text claims it, so that another topic is not opened without a word. */
export const TopicDirtyContext = createContext<((isDirty: () => boolean) => () => void) | null>(null);

export function useTopicDirty(dirty: boolean) {
  const claim = useContext(TopicDirtyContext);
  useEffect(() => (dirty && claim ? claim(() => true) : undefined), [claim, dirty]);
}
