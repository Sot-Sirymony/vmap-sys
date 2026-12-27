import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useInPlace } from './InPlaceContext';
import { inPlaceTarget } from './target';

/** V121 (BR-121-1): `navigate` for buttons and menus: what can be shown where the person is, is shown there. */
export function useGo() {
  const inPlace = useInPlace();
  const navigate = useNavigate();
  return useCallback((to: string, from?: string) => {
    const target = inPlace ? inPlaceTarget(to) : null;
    if (inPlace && target?.type === 'record') inPlace.show(target.kind, target.id, from);
    else if (inPlace?.openForm && target?.type === 'form') inPlace.openForm(target);
    else void navigate(to);
  }, [inPlace, navigate]);
}
