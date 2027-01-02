import { Suspense, type ComponentProps } from 'react';
import { lazyPart } from '../common/lazyPart';
import type { DreamCoachChat } from './DreamCoachChat';

const Chat = lazyPart(() => import('./DreamCoachChat').then((module) => ({ default: module.DreamCoachChat })));

/** V130 (FR-130-17): the assistant's conversation is downloaded when it is first shown. */
export function LazyDreamCoachChat(props: Readonly<ComponentProps<typeof DreamCoachChat>>) {
  return <Suspense fallback={null}><Chat {...props} /></Suspense>;
}
