'use client';

import { useEffect, useRef } from 'react';
import HL from '../figures/kernel.js';
import { mount } from '../figures/rath-wheel.js';

/** The channel's signature: a chariot wheel that follows the pointer across its whole section. */
export function Wheel() {
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const box = stage.current!;
    const section = box.closest('section')!;
    HL.inject(document);
    const figure = mount({ stage: box, svg: svg.current!, read: { textContent: '' } }, 1);
    const forward = (event: PointerEvent) => {
      if (event.target === box) return;
      const { clientX, clientY, pointerType } = event;
      box.dispatchEvent(new PointerEvent(event.type, { clientX, clientY, pointerType }));
    };
    section.addEventListener('pointermove', forward);
    section.addEventListener('pointerleave', forward);
    return () => {
      section.removeEventListener('pointermove', forward);
      section.removeEventListener('pointerleave', forward);
      figure.destroy();
    };
  }, []);

  return <div ref={stage} className="wheel" data-hairline="rath-wheel" aria-hidden="true">
    <svg ref={svg} viewBox="0 0 400 320" />
  </div>;
}
