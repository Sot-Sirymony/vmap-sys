import { useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import useMediaQuery from '@mui/material/useMediaQuery';

export type PhoneSelect = {
  /** Only a phone needs Select; a computer has its tick boxes. */
  available: boolean;
  on: boolean;
  start: () => void;
  done: () => void;
};

const PARAM = 'select';

/**
 * V103 (FR-103-32): selecting on a phone. It is kept in the page address as a
 * step of its own, so that Back leaves it.
 */
export function usePhoneSelect(): PhoneSelect {
  const phone = useMediaQuery('(max-width:599.95px)');
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const added = useRef(false);

  function go(replace: boolean) {
    const text = params.toString();
    void navigate({ search: text ? `?${text}` : '' }, { replace });
  }

  return {
    available: phone,
    on: phone && params.get(PARAM) === '1',
    start: () => {
      added.current = true;
      params.set(PARAM, '1');
      go(false);
    },
    done: () => {
      // A step this page added is taken back; a link that opened in selection is only tidied.
      if (added.current) {
        added.current = false;
        void navigate(-1);
      } else {
        params.delete(PARAM);
        go(true);
      }
    },
  };
}
