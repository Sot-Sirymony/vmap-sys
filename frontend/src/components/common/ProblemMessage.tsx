import { problemText, type Problem } from '../../utils/problem';
import { ErrorMessage } from './ErrorMessage';

/** V114 (FR-114-10): a problem in the language of the page, with the English of the server below when that is all there is. */
export function ProblemMessage({ problem }: Readonly<{ problem: Problem }>) {
  const { text, original } = problemText(problem);
  return (
    <ErrorMessage message={original ? <>{text}<span className="problem-original" lang="en">{original}</span></> : text} />
  );
}
