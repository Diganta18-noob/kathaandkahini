import { published } from './catalogue.generated.ts';
import { episodes } from './episodes.ts';

export type Series = 'mahabharata' | 'ramayana' | 'festival';
export type Film = {
  id: string;
  series: Series;
  number: number;
  title: string;
  text: string;
  cover: string;
  source: { kind: 'site'; src: string } | { kind: 'youtube'; videoId: string };
};

export const films: Film[] = [
  ...episodes.map((episode): Film => ({
    id: episode.id,
    series: episode.id === 'chhath' ? 'festival' : 'mahabharata',
    number: Number(episode.number),
    title: episode.title,
    text: episode.text,
    cover: `/covers/${episode.id}.webp`,
    source: { kind: 'site', src: `/assets/${episode.id}.mp4` },
  })),
  ...published.map(({ videoId, ...episode }): Film => ({
    ...episode,
    cover: `/covers/${episode.id}.webp`,
    source: { kind: 'youtube', videoId },
  })),
];

export const filmsIn = (series: Series) =>
  films.filter(film => film.series === series).sort((a, b) => a.number - b.number);

export const latest = (series: 'mahabharata' | 'ramayana') => filmsIn(series).at(-1)!;

export const findFilm = (id: string | null) => films.find(film => film.id === id);

export function neighbours(film: Film): { previous?: Film; next?: Film } {
  const list = filmsIn(film.series);
  const index = list.findIndex(item => item.id === film.id);
  return { previous: list[index - 1], next: list[index + 1] };
}
