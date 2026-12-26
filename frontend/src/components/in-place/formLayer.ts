import { createContext, useContext } from 'react';
import { useSearchParams, type SetURLSearchParams } from 'react-router';

/**
 * V121: a list page shown only for its window. It reads its parameters from here and not from the address,
 * and draws nothing but what it opens.
 */
export type FormLayer = {
  params: URLSearchParams;
  setParams: SetURLSearchParams;
  /** A window of this layer is on the screen; the answer is called when it goes. */
  opened: () => () => void;
  /** The record the window's form has just added. */
  created: (id: number) => void;
  /** D-121-4: the page of the record being edited, offered inside the window. */
  link?: { to: string; label: string };
};

export const FormLayerContext = createContext<FormLayer | null>(null);

export const useFormLayer = () => useContext(FormLayerContext);

/** The page's parameters: those of its address, or those of the window it is shown for. */
export function usePageParams(): [URLSearchParams, SetURLSearchParams] {
  const layer = useFormLayer();
  const fromAddress = useSearchParams();
  return layer ? [layer.params, layer.setParams] : fromAddress;
}
