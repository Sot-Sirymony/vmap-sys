import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { Button } from '../components/common/Button';
import { JourneyActions } from '../components/support/JourneyHeader';
import { AddWhoCanHelpDialog } from '../components/who-can-help/AddWhoCanHelpDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { tr } from '../i18n/translate';
import { HelpersPage } from './HelpersPage';
import { PageSection } from './PageSection';
import { PartnersPage } from './PartnersPage';

export type WhoSection = 'people' | 'resources';

/**
 * V80 (FR-80-11 to FR-80-14, D-80-2): one page for who can help. People are the partners, each with where their
 * help stands; Resources are the helpers that are not people. /partners and /helpers open the matching section,
 * so their filters and ?create= links keep working. One Add, with a Person or Resource switch.
 */
export function WhoCanHelpPage({ section }: Readonly<{ section: WhoSection }>) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  // A new person reloads the People list.
  const [version, setVersion] = useState(0);

  return (
    <PageSection
      title={tr('Who can help')}
      subtitle={tr('The people and resources that can help you get past your obstacles.')}
      // V98: Get help and Follow-ups due sit in the heading, as on Obstacles and Requests.
      actions={(
        <>
          <JourneyActions token={token} />
          <Button type="button" onClick={() => setAdding(true)}>{tr('Add')}</Button>
        </>
      )}
    >
      <Tabs value={section} aria-label={tr('Who can help')} sx={{ mb: 2 }}>
        <Tab value="people" label={tr('People')} component={RouterLink} to="/partners" />
        <Tab value="resources" label={tr('Resources')} component={RouterLink} to="/helpers" />
      </Tabs>
      {section === 'people' ? <PartnersPage key={version} embedded /> : <HelpersPage embedded />}
      {adding && token && (
        <AddWhoCanHelpDialog token={token} initialKind={section === 'people' ? 'PERSON' : 'RESOURCE'}
          onClose={() => setAdding(false)}
          onAdded={(partner) => {
            setAdding(false);
            showToast(tr('Added {name}.', { name: partner.name }));
            if (section === 'people') {
              setVersion((current) => current + 1);
            } else {
              navigate('/partners');
            }
          }}
          onMoreDetails={(name) => {
            setAdding(false);
            navigate(`/partners?${new URLSearchParams({ create: 'partner', status: 'TO_CONTACT', ...(name ? { name } : {}) }).toString()}`);
          }}
          onResource={() => {
            setAdding(false);
            navigate('/helpers?create=helper');
          }} />
      )}
    </PageSection>
  );
}
