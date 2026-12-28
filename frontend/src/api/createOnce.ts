import { apiClient, ApiError, clearApiCache } from './apiClient';
import { NoAnswerError } from './noAnswer';
import { numberForWords } from './saveNumber';

/** No answer of VMS came, so the record may have been made. */
function isUnknown(error: unknown) {
  return error instanceof NoAnswerError || (error instanceof ApiError && error.bare);
}

/**
 * V118 (FR-118-01 to FR-118-06): a create that is saved once, however often it is sent. A form gives its own number
 * (useSaveNumber), which stays the same when its text is changed after a lost answer. Without one the words decide.
 */
export async function createOnce<T>(path: string, token: string, request: unknown, saveNumber?: string): Promise<T> {
  const body = JSON.stringify(request);
  const words = saveNumber ? null : numberForWords(path, body);
  try {
    const created = await apiClient<T>(path, {
      method: 'POST', token, body, headers: { 'Idempotency-Key': saveNumber ?? words!.number },
    });
    words?.answered();
    return created;
  } catch (error) {
    if (isUnknown(error)) {
      words?.notAnswered();
      clearApiCache();
    } else {
      words?.answered();
    }
    throw error;
  }
}
