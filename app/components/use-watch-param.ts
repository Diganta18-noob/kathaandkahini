'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { findFilm, type Film } from '../catalogue';
import { fromOldLink, withWatch } from '../watch-url';

/** Keeps the open episode in the address, so it can be shared and Back closes it. */
export function useWatchParam() {
  const [film, setFilm] = useState<Film>();
  const pushed = useRef(false);

  useEffect(() => {
    const read = () => {
      pushed.current = false;
      setFilm(findFilm(new URLSearchParams(location.search).get('watch')));
    };
    const old = fromOldLink(location.hash, id => !!findFilm(id));
    if (old) history.replaceState(null, '', old);
    read();
    addEventListener('popstate', read);
    return () => removeEventListener('popstate', read);
  }, []);

  const open = useCallback((next: Film) => {
    const isOpen = findFilm(new URLSearchParams(location.search).get('watch'));
    const address = withWatch(location.href, next.id);
    if (isOpen) history.replaceState(null, '', address);
    else {
      history.pushState(null, '', address);
      pushed.current = true;
    }
    setFilm(next);
  }, []);

  const close = useCallback(() => {
    if (pushed.current) history.back();
    else history.replaceState(null, '', withWatch(location.href, null));
    setFilm(undefined);
  }, []);

  return { film, open, close };
}
