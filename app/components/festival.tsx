'use client';

import { findFilm, type Film } from '../catalogue';
import { Button } from '@astryxdesign/core/Button';

const film = findFilm('chhath')!;

export function Festival({ onWatch }: { onWatch(film: Film): void }) {
  return <section id="festivals" className="festival" aria-labelledby="festival-title"><div className="wrap">
    <img src={film.cover} alt="" width="540" height="960" loading="lazy" />
    <div>
      <h2 id="festival-title">{film.title}</h2>
      <p>A Chhath Puja film, from the evening offering to the first light of dawn at the ghat.</p>
      <Button label="Watch the Chhath film" onClick={() => onWatch(film)} />
    </div>
  </div></section>;
}
