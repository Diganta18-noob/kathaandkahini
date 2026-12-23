'use client';

import { useEffect, useRef } from 'react';

/** Fades its block in the first time it is seen. Without JavaScript the block is simply visible. */
export function Reveal({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current!;
    if (element.getBoundingClientRect().top < innerHeight) return;
    element.classList.add('reveal-wait');
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.classList.remove('reveal-wait');
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={box} className="reveal">{children}</div>;
}
