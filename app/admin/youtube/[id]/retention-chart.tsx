'use client';

import { useState, type PointerEvent } from 'react';

/** Share of the starting viewers still watching at each second. Labels are HTML, so they stay readable on a phone. */
export function RetentionChart({ curve, duration, drops }: {
  curve: [number, number][]; duration: number; drops: { point: number }[];
}) {
  const [picked, setPicked] = useState<number>();
  const base = curve[0][1];
  const top = Math.max(1, ...curve.map(([, value]) => value / base)) * 1.05;
  const x = (second: number) => second / duration * 100;
  const y = (share: number) => (1 - share / top) * 100;
  const line = curve.map(([second, value]) => `${x(second).toFixed(2)},${y(value / base).toFixed(2)}`).join(' ');
  const step = duration <= 40 ? 5 : duration <= 80 ? 10 : 30;
  const at = (index: number) => ({ left: `${x(curve[index][0])}%`, top: `${y(curve[index][1] / base)}%` });

  function pick(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const second = (event.clientX - box.left) / box.width * duration;
    setPicked(curve.reduce((best, [time], i) => Math.abs(time - second) < Math.abs(curve[best][0] - second) ? i : best, 0));
  }

  return <figure className="retention">
    <div className="retention-plot" role="img" aria-label="Share of starting viewers still watching, by second. The numbers are listed below."
      onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setPicked(undefined)}>
      {[0, 0.5, 1].map(level => <span key={level} className="retention-level" style={{ top: `${y(level)}%` }}>{level * 100}%</span>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points={`${x(curve[0][0])},100 ${line} ${x(curve.at(-1)![0])},100`} />
        <polyline points={line} vectorEffect="non-scaling-stroke" />
      </svg>
      {drops.map(({ point }, i) => <b key={point} className="retention-drop" style={at(point)}>{i + 1}</b>)}
      {picked !== undefined && <><i className="retention-cursor" style={{ left: at(picked).left }} /><i className="retention-dot" style={at(picked)} /></>}
    </div>
    <div className="retention-seconds" aria-hidden="true">{Array.from({ length: Math.floor(duration / step) + 1 }, (_, i) =>
      <span key={i} style={{ left: `${x(i * step)}%` }}>{i * step}s</span>)}</div>
    <figcaption>{picked === undefined ? 'Viewers still watching, compared with the first moment. Replays can push it above 100%.'
      : `${curve[picked][0].toFixed(1)}s: ${Math.round(curve[picked][1] / base * 100)}% of starting viewers`}</figcaption>
  </figure>;
}
