'use client';

import type { Series } from '../catalogue';

export function SiteHeader({ onSeries }: { onSeries(series: Series): void }) {
  return <>
    <a className="skip-link" href="#episodes">Skip to episodes</a>
    <header className="site-header"><div className="wrap">
      <a className="wordmark" href="/"><img src="/assets/logo.svg" width="36" height="36" alt="" />Katha &amp; Kahini</a>
      <nav aria-label="Main">
        <a href="#episodes" onClick={() => onSeries('mahabharata')}>Mahabharata</a>
        <a href="#episodes" onClick={() => onSeries('ramayana')}>Ramayana</a>
        <a href="#festivals" className="wide-only">Festivals</a>
        <a href="https://www.instagram.com/kathaandkahini/" className="wide-only">Instagram</a>
      </nav>
    </div></header>
  </>;
}
