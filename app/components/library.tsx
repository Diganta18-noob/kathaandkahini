'use client';

import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { filmsIn, type Film, type Series } from '../catalogue';
import { FilmCard } from './film-card';
import { Reveal } from './reveal';

const PAGE = 12;

export function Library({ series, onSeries, onWatch }: {
  series: Series; onSeries(series: Series): void; onWatch(film: Film): void;
}) {
  const [order, setOrder] = useState('newest');
  const [shown, setShown] = useState(PAGE);
  const [lastSeries, setLastSeries] = useState(series);
  const [switched, setSwitched] = useState(false);
  if (series !== lastSeries) {
    setLastSeries(series);
    setShown(PAGE);
    setSwitched(true);
  }
  const list = order === 'newest' ? filmsIn(series).reverse() : filmsIn(series);

  return <section id="episodes" className="library" aria-labelledby="library-title"><div className="wrap">
    <h2 id="library-title">Episodes</h2>
    <div className="library-bar">
      <TabList role="tablist" size="lg" edge="outset" aria-label="Epic" value={series} onChange={value => onSeries(value as Series)}>
        <Tab value="mahabharata" label="Mahabharata" panelId="episode-panel" />
        <Tab value="ramayana" label="Ramayana" panelId="episode-panel" />
      </TabList>
      <SegmentedControl label="Order" value={order} onChange={value => { setOrder(value); setShown(PAGE); setSwitched(true); }}>
        <SegmentedControlItem value="newest" label="Newest first" />
        <SegmentedControlItem value="start" label="From the start" />
      </SegmentedControl>
    </div>
    <div id="episode-panel" role="tabpanel" aria-label={series === 'ramayana' ? 'Ramayana' : 'Mahabharata'}>
      <Reveal><ul className={switched ? 'film-grid switched' : 'film-grid'} key={series + order}>
        {list.slice(0, shown).map(film => <li key={film.id}><FilmCard film={film} onWatch={onWatch} /></li>)}
      </ul></Reveal>
      {shown < list.length && <div className="library-more">
        <Button size="lg" label="Show more" onClick={() => setShown(shown + PAGE)} />
      </div>}
    </div>
  </div></section>;
}
