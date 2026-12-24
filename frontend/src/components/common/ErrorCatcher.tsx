import { Component, type ReactNode } from 'react';
import { newReference, recordFailure, type FailurePlace } from '../../utils/pageFailures';
import { allowNewAttempt, FileLoadError } from './lazyPart';

export type Problem = { error: unknown; reference: string };

type Props = {
  children: ReactNode;
  /** How the failure is named in the error log. */
  place: FailurePlace;
  /** A failure is forgotten when this changes, for example on another page. */
  resetKey?: unknown;
  fallback: (problem: Problem, retry: () => void) => ReactNode;
};

/** V100: catches a failure in its children, writes it to the error log and shows `fallback` in their place. */
export class ErrorCatcher extends Component<Props, { problem: Problem | null }> {
  state: { problem: Problem | null } = { problem: null };

  static getDerivedStateFromError(error: unknown) {
    return { problem: { error, reference: newReference() } };
  }

  componentDidCatch(error: unknown) {
    allowNewAttempt();
    const place = error instanceof FileLoadError && this.props.place === 'page-draw' ? 'page-load' : this.props.place;
    void recordFailure(place, error, this.state.problem?.reference ?? newReference());
  }

  componentDidUpdate(previous: Props, before: { problem: Problem | null }) {
    // Not in the update that brought the failure itself: that one often comes with the new page.
    if (this.state.problem && before.problem === this.state.problem && previous.resetKey !== this.props.resetKey) {
      this.retry();
    }
  }

  retry = () => this.setState({ problem: null });

  render() {
    return this.state.problem ? this.props.fallback(this.state.problem, this.retry) : this.props.children;
  }
}
