'use client';

import { useCallback, useEffect, useState } from 'react';
import { findFilm, type Film } from '../catalogue';
import { fromOldLink, withWatch } from '../watch-url';

const filmInAddress = () => findFilm(new URLSearchParams(location.search).get('watch'));

/** On a history entry this page added, so closing can go back to where the film was opened. It survives Forward and reload. */
const opened = { openedHere: true };
const openedHere = () => !!history.state?.openedHere;

/** Keeps the open episode in the address, so it can be shared and Back closes it. */
export function useWatchParam() {
  const [film, setFilm] = useState<Film>();

  useEffect(() => {
    const old = fromOldLink(location.hash, id => !!findFilm(id));
    if (old) history.replaceState(null, '', old);
    const read = () => setFilm(filmInAddress());
    read();
    addEventListener('popstate', read);
    return () => removeEventListener('popstate', read);
  }, []);

  const open = useCallback((next: Film) => {
    const address = withWatch(location.href, next.id);
    if (filmInAddress()) history.replaceState(openedHere() ? opened : null, '', address);
    else history.pushState(opened, '', address);
    setFilm(next);
  }, []);

  const close = useCallback(() => {
    if (openedHere()) history.back();
    else history.replaceState(null, '', withWatch(location.href, null));
    setFilm(undefined);
  }, []);

  return { film, open, close };
}
