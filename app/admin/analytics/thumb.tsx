'use client';

import { useState } from 'react';

/** Shows the first picture that loads. A picture can fail before the page is interactive, so it is also checked when it appears. */
export function Thumb({ src, large }: { src: string[]; large?: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  const link = src.find(item => !failed.includes(item));
  const next = () => link && setFailed(list => list.includes(link) ? list : [...list, link]);
  return <span className={`thumb${large ? ' thumb-large' : ''}`}>{link &&
    // eslint-disable-next-line @next/next/no-img-element
    <img key={link} src={link} alt="" loading="lazy" referrerPolicy="no-referrer" onError={next} ref={image => { if (image?.complete && image.currentSrc && !image.naturalWidth) next(); }} />}</span>;
}
