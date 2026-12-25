import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { formatDate } from '../../../i18n/formatDate';
import { tr } from '../../../i18n/translate';
import type { CoachComment } from '../../../types/vision';

/** Every comment, newest first, each with who wrote it (FR-104-19): a cohort can have had an earlier coach. */
export function CommentHistory({ comments }: Readonly<{ comments: CoachComment[] }>) {
  return (
    <Card component="section" aria-label={tr('Comments')}>
      <CardHeader title={tr('Comments')} subheader={tr('The participant sees these on their Today page')} />
      <CardContent>
        <Stack spacing={1.5}>
          {comments.map((comment) => (
            <Box key={comment.id} sx={{ borderLeft: 3, borderColor: 'divider', pl: 1.5 }}>
              <Typography variant="caption" color="text.secondary">
                {[comment.coachName ?? tr('Earlier coach'), formatDate(new Date(comment.createdAt)), comment.targetTitle].filter(Boolean).join(' · ')}
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{comment.body}</Typography>
              <Chip size="small" sx={{ mt: 0.5 }} label={comment.readAt ? tr('Read') : tr('Not read yet')} />
            </Box>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
