export function withWatch(url: string, id: string | null) {
  const next = new URL(url, 'http://site');
  if (id) next.searchParams.set('watch', id);
  else next.searchParams.delete('watch');
  return next.pathname + next.search + next.hash;
}

export const embedUrl = (videoId: string) =>
  `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`;

/** The old home page used section links such as /#part-3; the Telegram bot sent them. */
export function fromOldLink(hash: string, isFilm: (id: string) => boolean): string | null {
  const id = hash.slice(1);
  return id && isFilm(id) ? `/?watch=${id}` : null;
}
