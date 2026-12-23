'use client';

import { useEffect, useRef, useState } from 'react';
import { type Episode, moveBetween, type Status, stepIndex, steps, view } from './workflow';

const POLL = 5000;
type Move = { from: number; to: number; key: number };

/** Development only: /making?sample plays a made-up episode through every step. */
function sampleStatus(tick: number): Status {
  const order: Episode['step'][] = ['episode', 'music', 'video', 'check', 'video', 'check', 'booking', 'done'];
  const step = order[tick % order.length], now = Date.now();
  return { episode: { series: 'ramayana', number: 99, step, state: step === 'done' ? 'finished' : 'running', since: Math.floor(now / 1000) - 720 }, updated: now, now };
}

export function LiveWorkflow() {
  const [status, setStatus] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const [move, setMove] = useState<Move | null>(null);
  const [now, setNow] = useState(0);
  const [sample, setSample] = useState(false);

  useEffect(() => {
    const playing = process.env.NODE_ENV === 'development' && new URLSearchParams(location.search).has('sample');
    setSample(playing);
    let last: Episode | null = null, ahead = 0, tick = 0, misses = 0, stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function load() {
      clearTimeout(timer);
      if (document.hidden) return;
      try {
        const next: Status = playing ? sampleStatus(tick++) : await fetch('/api/workflow', { signal: AbortSignal.timeout(10_000) })
          .then(response => { if (!response.ok) throw new Error(); return response.json(); });
        if (stopped) return;
        const line = moveBetween(last, next.episode);
        if (line) setMove({ ...line, key: Date.now() });
        last = next.episode;
        ahead = next.now - Date.now();
        misses = 0;
        setStatus(next);
        setNow(next.now);
        setFailed(false);
      } catch {
        if (stopped) return;
        setNow(Date.now() + ahead);
        if (++misses >= 3) setFailed(true);
      }
      clearTimeout(timer);
      timer = setTimeout(load, playing ? 3000 : POLL);
    }
    load();
    document.addEventListener('visibilitychange', load);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', load); };
  }, []);

  const line = failed ? { badge: 'Offline', live: false, title: 'Live progress is unavailable', text: 'It returns by itself' }
    : status ? view(status, now) : { badge: 'Loading', live: false, title: 'Looking for the current episode', text: '' };
  const episode = failed ? null : status?.episode ?? null;

  return <section className="workflow" aria-label="Current episode">
    <div className="workflow-status">
      <span className={line.live ? 'badge is-live' : 'badge'}>{sample ? 'Example' : line.badge}</span>
      <div aria-live="polite"><h2>{line.title}</h2></div>
      <p>{line.text}</p>
    </div>
    <Track episode={episode} live={line.live} move={move} />
    <Track episode={episode} live={line.live} move={move} upright />
    <ol className="sr-steps">{steps.map((step, index) =>
      <li key={step.id} aria-current={episode && stepIndex(episode) === index ? 'step' : undefined}>{step.label}</li>)}</ol>
  </section>;
}

function Track({ episode, live, move, upright = false }: { episode: Episode | null; live: boolean; move: Move | null; upright?: boolean }) {
  const at = (index: number): [number, number] => upright ? [84, 44 + index * 104] : [80 + index * 192, 64];
  const current = episode ? stepIndex(episode) : -1;
  const back = upright ? `M54 356 C4 356 4 252 54 252` : 'M656 142 C656 204 464 204 464 142';
  const path = move && (move.to < move.from ? back : `M${at(move.from).join(' ')} L${at(move.to).join(' ')}`);

  return <svg className={upright ? 'track upright' : 'track'} viewBox={upright ? '0 0 320 608' : '0 0 1120 224'} aria-hidden="true">
    {steps.slice(1).map((step, index) => {
      const [x1, y1] = at(index), [x2, y2] = at(index + 1);
      return <line key={step.id} className={index < current ? 'rail passed' : 'rail'} pathLength={1} style={{ animationDelay: `${index * 120}ms` }}
        x1={upright ? x1 : x1 + 30} y1={upright ? y1 + 30 : y1} x2={upright ? x2 : x2 - 30} y2={upright ? y2 - 30 : y2} />;
    })}
    <path className="rail return" d={back} />
    <path className="return-tip" d={upright ? 'M46 246 L55 252 L46 258' : 'M458 150 L464 141 L470 150'} />
    <text className="return-label" x={upright ? 132 : 560} y={upright ? 309 : 214} textAnchor={upright ? 'start' : 'middle'}>back for changes</text>
    {steps.map((step, index) => {
      const [x, y] = at(index);
      const state = index === current ? 'current' : index < current ? 'passed' : 'ahead';
      return <g key={step.id} className={`lamp ${state}${live ? ' burning' : ''}`} transform={`translate(${x} ${y})`}>
        <circle className="halo" r="42" />
        <circle className="bowl" r="30" />
        <path className="flame" d="M0 -17 C9 -6 12 1 12 6 A12 12 0 0 1 -12 6 C-12 1 -9 -6 0 -17 Z" />
        <text x={upright ? 48 : 0} y={upright ? 6 : 62} textAnchor={upright ? 'start' : 'middle'}>{step.label}</text>
      </g>;
    })}
    {path && <Spark key={move!.key} path={path} />}
  </svg>;
}

function Spark({ path }: { path: string }) {
  const motion = useRef<SVGAnimationElement>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setGone(true); return; }
    motion.current?.beginElement();
    const timer = setTimeout(() => setGone(true), 1200);
    return () => clearTimeout(timer);
  }, []);
  if (gone) return null;
  return <circle className="spark" r="6"><animateMotion ref={motion} path={path} dur="1.2s" begin="indefinite" fill="freeze"
    calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" /></circle>;
}
