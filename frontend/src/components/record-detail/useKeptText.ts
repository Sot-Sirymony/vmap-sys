import { createContext, useContext, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { draftKey, readDraft, removeDraft, writeDraft } from '../../utils/sessionDrafts';

/** The record whose fields are on the screen, such as "task-7". */
export const RecordKeyContext = createContext<string | null>(null);

/**
 * V115 (FR-115-16): what is typed in one field of a record and not saved yet stays in this tab, as in the forms
 * (D-98-5), so going to another record or closing the drawer loses nothing. Answers what was found on opening.
 */
export function useKeptText(field: string) {
  const record = useContext(RecordKeyContext);
  const userId = useContext(AuthContext)?.user?.id;
  const key = record ? draftKey(userId, `record:${record}:${field}`) : null;
  const [found, setFound] = useState(() => readDraft<string>(key));

  return {
    found,
    keep: (text: string) => writeDraft(key, text),
    forget: () => {
      removeDraft(key);
      setFound(null);
    },
  };
}
