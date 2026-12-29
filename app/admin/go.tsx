'use client';

import { PrefetchKind } from 'next/dist/client/components/router-reducer/router-reducer-types';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ComponentProps, type PointerEvent } from 'react';

type Props = Omit<ComponentProps<typeof Link>, 'prefetch' | 'href'> & { href: string; ready?: boolean };

/** A studio link that has its page ready before the click: at once for `ready` links, otherwise when the pointer, finger or focus reaches it. */
export function Go({ ready = false, href, onPointerEnter, ...link }: Props) {
  const [near, setNear] = useState(false), router = useRouter();
  // Next.js prepares only links that are on screen. The menu scrolls sideways in a narrow window, so its hidden links are prepared here.
  useEffect(() => { if (ready) router.prefetch(href, { kind: PrefetchKind.FULL }); }, [ready, href, router]);
  return <Link {...link} href={href} prefetch={near} onFocus={() => setNear(true)} onTouchStart={() => setNear(true)}
    onPointerEnter={(event: PointerEvent<HTMLAnchorElement>) => { setNear(true); onPointerEnter?.(event); }} />;
}
