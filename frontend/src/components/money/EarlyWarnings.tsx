import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { TriangleAlert } from 'lucide-react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { hideEarlyWarning, listEarlyWarnings } from '../../api/moneyApi';
import { ICON_SIZE } from '../../design/sizes';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import type { EarlyWarning } from '../../types/money';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { LoadFailed } from '../common/LoadFailed';
import { ShortageDialog } from './ShortageDialog';
import { wayToAct, warningText } from './warningTexts';

type EarlyWarningsProps = {
  token: string;
  dreamId: number;
  /** A new number, or a new object, is a reason to look again. */
  version?: number;
  changedWith?: unknown;
  onPlanChanged: () => Promise<void>;
};

/**
 * V134 (FR-134-29 to FR-134-31): what may go wrong with this plan, each with its reason and one way to act. Nothing is shown
 * when there is nothing to say, and nothing changes without a press.
 */
export function EarlyWarnings({ token, dreamId, version = 0, changedWith, onPlanChanged }: Readonly<EarlyWarningsProps>) {
  const { t } = useI18n();
  const action = useDialogAction();
  const [warnings, setWarnings] = useState<EarlyWarning[]>([]);
  const [failed, setFailed] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [shortage, setShortage] = useState<EarlyWarning | null>(null);

  const load = useCallback(async () => {
    try {
      setWarnings(await listEarlyWarnings(token, dreamId));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [token, dreamId]);

  useEffect(() => {
    void load();
  }, [load, version, changedWith]);

  const hide = (warning: EarlyWarning, hidden: boolean) => action.run(async () => {
    await hideEarlyWarning(token, dreamId, warning, hidden);
    await load();
  }, t('The warning could not be changed.'));

  if (failed) return <LoadFailed text={t('The early warnings could not be loaded.')} onRetry={() => void load()} />;
  if (warnings.length === 0) return null;
  const hidden = warnings.filter((warning) => warning.hidden);
  const shown = showHidden ? warnings : warnings.filter((warning) => !warning.hidden);
  return (
    <Card component="section" aria-label={t('Early warnings')} sx={{ mb: 2 }}>
      <CardContent sx={{ display: 'grid', gap: 1.5 }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>{t('Early warnings')}</Typography>
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.5 }}>
          {shown.map((warning) => {
            const { title, reason } = warningText(warning, t);
            const way = wayToAct(warning, dreamId, t);
            return (
              <Box component="li" key={warning.kind} sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                <TriangleAlert size={ICON_SIZE.control} aria-hidden style={{ flexShrink: 0, marginTop: 2 }} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{title}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{reason}</Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mt: 0.5 }}>
                    {way.to ? <Link component={RouterLink} to={way.to} variant="body2" className="touch-link">{way.label}</Link>
                      : <Button variant="secondary" onClick={() => setShortage(warning)}>{way.label}</Button>}
                    <Button variant="text" disabled={action.running} onClick={() => void hide(warning, !warning.hidden)}
                      aria-label={warning.hidden ? t('Show again: {title}', { title }) : t('Hide until it changes: {title}', { title })}>
                      {warning.hidden ? t('Show again') : t('Hide until it changes')}
                    </Button>
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Box>
        {hidden.length > 0 && (
          <Box>
            <Button variant="text" aria-expanded={showHidden} onClick={() => setShowHidden(!showHidden)}>
              {showHidden ? t('Leave out the hidden ones') : t('Show hidden warnings ({count})', { count: hidden.length })}
            </Button>
          </Box>
        )}
        <FormError failure={action.failure} slow={action.slow} />
      </CardContent>
      {shortage && (
        <ShortageDialog token={token} dreamId={dreamId} warning={shortage} onClose={() => setShortage(null)}
          onChanged={async () => { await onPlanChanged(); await load(); }} />
      )}
    </Card>
  );
}
