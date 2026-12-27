import Typography from '@mui/material/Typography';
import { Button } from '../common/Button';
import { tr } from '../../i18n/translate';
import type { Obstacle } from '../../types/vision';

/** The name of the helper the next step is about. */
export function nextStepName(obstacle: Obstacle): string {
  return obstacle.helpers?.find((helper) => helper.helperId === obstacle.nextStepHelperId)?.name ?? '';
}

/**
 * V80 (FR-80-03, BO-80-5, NFR-80-02): the one next step of an open obstacle, in words. Find help, Ask for help,
 * Follow up, Write down the answer and Close are buttons; Waiting is a line. Nothing shows once it is closed.
 */
export function ObstacleNextStepAction({ obstacle, onFindHelp, onAsk, onFollowUp, onAnswer, onClose }: Readonly<{
  obstacle: Obstacle;
  onFindHelp: () => void;
  onAsk: () => void;
  onFollowUp: () => void;
  /** V106 (FR-106-18): write down the answer the person named by the next step gave. */
  onAnswer: () => void;
  onClose: () => void;
}>) {
  if (obstacle.archived || !obstacle.nextStep) {
    return null;
  }
  const name = nextStepName(obstacle);
  switch (obstacle.nextStep) {
    case 'FIND_HELP':
      return <Button variant="secondary" onClick={onFindHelp} aria-label={tr('Find help for {title}', { title: obstacle.title })}>{tr('Find help')}</Button>;
    case 'ASK':
      return (
        <Button variant="secondary" onClick={onAsk} aria-label={tr('Ask for help with {title}', { title: obstacle.title })}>
          {name ? tr('Ask {name}', { name }) : tr('Ask for help')}
        </Button>
      );
    case 'FOLLOW_UP':
      return (
        <Button variant="secondary" onClick={onFollowUp} aria-label={tr('Follow up on {title}', { title: obstacle.title })}>
          {name ? tr('Follow up with {name}', { name }) : tr('Follow up')}
        </Button>
      );
    case 'WRITE_ANSWER':
      return (
        <Button variant="secondary" onClick={onAnswer} aria-label={tr('Write down the answer about {title}', { title: obstacle.title })}>
          {tr('Write down the answer')}
        </Button>
      );
    case 'CLOSE':
      return <Button variant="secondary" onClick={onClose} aria-label={tr('Close {title}', { title: obstacle.title })}>{tr('Close')}</Button>;
    default:
      return (
        <Typography variant="body2" color="text.secondary" component="span" className="obstacle-waiting">
          {name ? tr('Waiting on {name}', { name }) : tr('Waiting')}
        </Typography>
      );
  }
}
