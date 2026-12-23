import { useAuth } from '../../context/AuthContext';
import { useBehaviourCheck } from '../../hooks/useBehaviourCheck';

/**
 * V92 (BRD V92.0.0): runs the behaviour check on every signed-in screen. It
 * shows nothing while it only collects (FR-92-32).
 */
export function BehaviourGate() {
  const { token } = useAuth();
  useBehaviourCheck(token);
  return null;
}
