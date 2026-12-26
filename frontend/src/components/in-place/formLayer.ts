import { useSearchParams, type SetURLSearchParams } from 'react-router';
import { useFormLayer } from '../common/Modal';

export { useFormLayer };

/** The page's parameters: those of its address, or those of the window it is shown for. */
export function usePageParams(): [URLSearchParams, SetURLSearchParams] {
  const layer = useFormLayer();
  const fromAddress = useSearchParams();
  return layer ? [layer.params, layer.setParams] : fromAddress;
}
