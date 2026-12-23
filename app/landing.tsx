'use client';

import { useState } from 'react';
import type { Series } from './catalogue';
import { Festival } from './components/festival';
import { Follow } from './components/follow';
import { Hero } from './components/hero';
import { Library } from './components/library';
import { Player } from './components/player';
import { SiteFooter } from './components/site-footer';
import { SiteHeader } from './components/site-header';
import { useWatchParam } from './components/use-watch-param';

export default function Landing() {
  const { film, open, close } = useWatchParam();
  const [series, setSeries] = useState<Series>('mahabharata');

  return <div className="home">
    <SiteHeader onSeries={setSeries} />
    <main>
      <Hero onWatch={open} />
      <Library series={series} onSeries={setSeries} onWatch={open} />
      <Festival onWatch={open} />
      <Follow />
    </main>
    <SiteFooter />
    <Player film={film} onChange={open} onClose={close} />
  </div>;
}
