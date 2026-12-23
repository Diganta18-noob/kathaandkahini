'use client';

import type { Film } from '../catalogue';

export function FilmCard({ film, onWatch }: { film: Film; onWatch(film: Film): void }) {
  return <button type="button" className="film-card" onClick={() => onWatch(film)}
    aria-label={`Watch episode ${film.number}: ${film.title}`}>
    <img src={film.cover} alt="" width="540" height="960" loading="lazy" />
    <span className="film-number">Episode {film.number}</span>
    <span className="film-title">{film.title}</span>
  </button>;
}
