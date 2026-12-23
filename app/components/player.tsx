'use client';

import { useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { neighbours, type Film } from '../catalogue';
import { embedUrl } from '../watch-url';

const seriesName = { mahabharata: 'Mahabharata', ramayana: 'Ramayana', festival: 'Festival story' };

function SiteVideo({ film, src }: { film: Film; src: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const playback = useRef<{ id: string; progress: number } | null>(null);

  function record(progress: number) {
    const watch = playback.current;
    if (!watch || progress <= watch.progress) return;
    watch.progress = progress;
    void fetch('/api/watch', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playbackId: watch.id, episode: film.id, progress }),
      keepalive: true,
    }).catch(() => {});
  }

  function startPlayback() {
    if (playback.current) return;
    playback.current = { id: crypto.randomUUID(), progress: -1 };
    record(0);
  }

  function trackProgress() {
    const media = video.current;
    if (!media || !Number.isFinite(media.duration) || media.duration <= 0) return;
    let seconds = 0;
    for (let i = 0; i < media.played.length; i++) seconds += media.played.end(i) - media.played.start(i);
    const percent = seconds / media.duration * 100;
    record(percent >= 95 ? 100 : Math.floor(percent / 25) * 25);
  }

  return <video ref={video} className="player-media" controls autoPlay playsInline poster={film.cover} src={src}
    onPlay={startPlayback} onTimeUpdate={trackProgress} onEnded={trackProgress} />;
}

export function Player({ film, onChange, onClose }: { film?: Film; onChange(film: Film): void; onClose(): void }) {
  const { previous, next } = film ? neighbours(film) : {};
  return <Dialog className="player" isOpen={Boolean(film)} onOpenChange={isOpen => { if (!isOpen) onClose(); }}
    width="min(440px, calc(100vw - 16px))" maxHeight="calc(100dvh - 16px)" padding={4}>
    {film && <>
      <DialogHeader title={film.title} onOpenChange={onClose}
        subtitle={film.series === 'festival' ? seriesName.festival : `${seriesName[film.series]} ${film.number}`} />
      {film.source.kind === 'site'
        ? <SiteVideo key={film.id} film={film} src={film.source.src} />
        : <iframe key={film.id} className="player-media" src={embedUrl(film.source.videoId)} title={film.title}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin" />}
      {film.source.kind === 'youtube' && <p className="player-link">
        <a href={`https://www.youtube.com/watch?v=${film.source.videoId}`} target="_blank" rel="noreferrer">Watch on YouTube</a>
      </p>}
      {(previous || next) && <div className="player-nav">
        <Button label="Previous" isDisabled={!previous} onClick={() => previous && onChange(previous)} />
        <Button label="Next" isDisabled={!next} onClick={() => next && onChange(next)} />
      </div>}
    </>}
  </Dialog>;
}
