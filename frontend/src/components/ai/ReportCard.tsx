import type { ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { Loading } from '../common/Loading';

type Props = {
  title: string;
  subheader: string;
  error: string;
  loading: boolean;
  /** V119 (FR-119-23): what to say when there are no figures; the report is then one line. */
  empty?: string | null;
  children?: ReactNode;
};

/** V119 (FR-119-23): one report on the Reports tab of AI settings. */
export function ReportCard({ title, subheader, error, loading, empty, children }: Readonly<Props>) {
  if (empty && !error && !loading) {
    return (
      <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 1, px: 2 }}>
        <Typography variant="body2" component="h2" sx={{ fontWeight: 700 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">{empty}</Typography>
      </Box>
    );
  }
  return (
    <Card sx={{ minWidth: 0 }}>
      <CardHeader title={title} subheader={subheader} />
      <CardContent sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5 }}>
        {error && <Alert severity="error">{error}</Alert>}
        {loading && !error && <Loading />}
        {!loading && !error && children}
      </CardContent>
    </Card>
  );
}

/** V119 (FR-119-24): a wide table scrolls inside its own frame, which the keyboard can reach. */
export function TableFrame({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return <Box sx={{ overflowX: 'auto' }} tabIndex={0} role="region" aria-label={label}>{children}</Box>;
}
