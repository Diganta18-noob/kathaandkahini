'use client';

import Link from 'next/link';
import { useState, type ComponentProps, type PointerEvent } from 'react';

/** A studio link that has its page ready before the click: at once for `ready` links, otherwise when the pointer, finger or focus reaches it. */
export function Go({ ready = false, onPointerEnter, ...link }: Omit<ComponentProps<typeof Link>, 'prefetch'> & { ready?: boolean }) {
  const [near, setNear] = useState(false);
  return <Link {...link} prefetch={ready || near} onFocus={() => setNear(true)} onTouchStart={() => setNear(true)}
    onPointerEnter={(event: PointerEvent<HTMLAnchorElement>) => { setNear(true); onPointerEnter?.(event); }} />;
}
