/** Where the signed-in session is kept in the browser. In a file of its own, so that the first file can look without loading the app. */
export const SESSION_KEY = 'visionMappingAuth';

/** Somebody was signed in here. The session may have ended since; the server decides that. */
export function wasSignedIn(): boolean {
  return [localStorage, sessionStorage].some((store) => store.getItem(SESSION_KEY) !== null);
}
