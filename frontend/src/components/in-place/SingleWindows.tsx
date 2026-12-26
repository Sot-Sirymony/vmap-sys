import { useEffect, useState } from 'react';
import { listDreams } from '../../api/dreamApi';
import { listGoals } from '../../api/goalApi';
import { getPartner } from '../../api/partnerApi';
import { listSteps } from '../../api/stepApi';
import { useAuth } from '../../context/AuthContext';
import type { Dream, Goal, Partner, VisionStep } from '../../types/vision';
import { LogContactDialog } from '../partners/ContactLogCard';
import { DreamEditDialog } from '../vision-map/DreamEditDialog';

type Props = Readonly<{ id: number; onDone: () => void }>;

/** FR-121-15: the Edit Dream form, over the page the person is on. */
export function DreamWindow({ id, onDone }: Props) {
  const { token } = useAuth();
  const [dream, setDream] = useState<Dream | null>(null);
  useEffect(() => {
    if (!token) return;
    listDreams(token).then((dreams) => {
      const found = dreams.find((item) => item.id === id);
      if (found) setDream(found);
      else onDone();
    }, onDone);
  }, [token, id, onDone]);
  return dream && token ? <DreamEditDialog token={token} dream={dream} onClose={onDone} onSaved={() => {}} /> : null;
}

/** FR-121-25: "Log contact" without going to the partner's page. */
export function ContactWindow({ id, onDone }: Props) {
  const { token, user } = useAuth();
  const [loaded, setLoaded] = useState<{ partner: Partner; goals: Goal[]; steps: VisionStep[] } | null>(null);
  useEffect(() => {
    if (!token) return;
    Promise.all([getPartner(token, id), listGoals(token), listSteps(token)])
      .then(([partner, goals, steps]) => setLoaded({ partner, goals, steps }), onDone);
  }, [token, id, onDone]);
  if (!loaded || !token) return null;
  return (
    <LogContactDialog token={token} partner={loaded.partner} goals={loaded.goals} steps={loaded.steps}
      defaultStepId={loaded.partner.relatedStepId ?? null} owner={user?.fullName ?? ''} onClose={onDone} onSaved={onDone} />
  );
}
