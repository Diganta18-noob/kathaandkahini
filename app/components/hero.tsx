'use client';

import { Button } from '@astryxdesign/core/Button';
import { latest, type Film } from '../catalogue';

export function Hero({ onWatch }: { onWatch(film: Film): void }) {
  return <section className="hero" aria-labelledby="headline">
    <div className="hero-painting" aria-hidden="true" />
    <div className="wrap"><div className="hero-text">
      <h1 id="headline">Stories from the epics</h1>
      <p>Illustrated short films, told in Hindi</p>
      <div className="hero-actions">
        <Button variant="primary" size="lg" label="Latest Mahabharata" onClick={() => onWatch(latest('mahabharata'))} />
        <Button size="lg" label="Latest Ramayana" onClick={() => onWatch(latest('ramayana'))} />
      </div>
    </div></div>
  </section>;
}
