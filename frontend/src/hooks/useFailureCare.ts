import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { sendWaitingFailures, setFailureLogToken } from '../utils/pageFailures';
import { watchTyping } from '../utils/unsavedWork';

/** V100: what the error pages and the version check need from the running app: typed text, and who is signed in. */
export function useFailureCare() {
  const { token } = useAuth();
  useEffect(watchTyping, []);
  useEffect(() => setFailureLogToken(token), [token]);
  useEffect(() => {
    const send = () => void sendWaitingFailures();
    window.addEventListener('online', send);
    return () => window.removeEventListener('online', send);
  }, []);
}
