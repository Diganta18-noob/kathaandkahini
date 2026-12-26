'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { count, day } from '../youtube/format';
import { PLATFORMS, scale, type PlatformKey } from './format';

export type Series = { platform: PlatformKey; points: [day: string, value: number, n?: number][] };

/** One line per platform on one shared scale. Labels are HTML, so they stay readable on a phone. */
export function LineChart({ series, label, prefix = '' }: { series: Series[]; label: string; prefix?: string }) {
  const days = [...new Set(series.flatMap(item => item.points.map(([date]) => date)))].sort();
  const [picked, setPicked] = useState<number>();
  if (days.length < 2) return <p>This chart needs at least two readings. It fills in as reports arrive.</p>;
  const { top, ticks } = scale(Math.max(...series.flatMap(item => item.points.map(([, value]) => value))));
  const first = Date.parse(days[0]), span = Date.parse(days.at(-1)!) - first;
  const x = (date: string) => (Date.parse(date) - first) / span * 100, y = (value: number) => (1 - value / top) * 100;

  function move(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect(), at = (event.clientX - box.left) / box.width * 100;
    setPicked(days.reduce((best, date, i) => Math.abs(x(date) - at) < Math.abs(x(days[best]) - at) ? i : best, 0));
  }
  function step(event: KeyboardEvent) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    setPicked(now => Math.min(days.length - 1, Math.max(0, (now ?? (by > 0 ? -1 : days.length)) + by)));
  }

  const shown = picked === undefined ? undefined : days[picked];
  return <figure className="lines">
    <ul className="legend">{series.map(({ platform }) => <li key={platform} data-platform={platform}>{PLATFORMS[platform]}</li>)}</ul>
    <div className="lines-plot" role="img" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read each point. The numbers are also listed below.`}
      onPointerMove={move} onPointerDown={move} onPointerLeave={() => setPicked(undefined)} onKeyDown={step} onBlur={() => setPicked(undefined)}>
      {ticks.map(tick => <span key={tick} className="lines-level" style={{ top: `${y(tick)}%` }}><b>{count(tick)}</b></span>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{series.map(({ platform, points }) =>
        <polyline key={platform} data-platform={platform} points={points.map(([date, value]) => `${x(date)},${y(value)}`).join(' ')} vectorEffect="non-scaling-stroke" />)}</svg>
      {shown && <i className="lines-cursor" style={{ left: `${x(shown)}%` }} />}
      {series.flatMap(({ platform, points }) => points.filter(([date], i) => shown ? date === shown : i === points.length - 1).map(([date, value]) =>
        <i key={platform + date} className="lines-dot" data-platform={platform} style={{ left: `${x(date)}%`, top: `${y(value)}%` }} />))}
    </div>
    <div className="plot-labels lines-days"><span>{day(days[0])}</span><span>{day(days.at(-1)!)}</span></div>
    <figcaption aria-live="polite">{!shown ? 'Point at the chart to read a value.' : <><strong>{prefix}{day(shown)}</strong>{series.map(({ platform, points }) => {
      const point = points.find(([date]) => date === shown);
      return point && <span key={platform} data-platform={platform}>{PLATFORMS[platform]} {count(point[1])}{point[2] != null && ` (${point[2]} ${point[2] === 1 ? 'video' : 'videos'})`}</span>;
    })}</>}</figcaption>
    <details><summary>Show the numbers</summary><div className="table-scroll"><table>
      <thead><tr><th scope="col">{prefix.trim() || 'Day'}</th>{series.map(({ platform }) => <th key={platform} scope="col">{PLATFORMS[platform]}</th>)}</tr></thead>
      <tbody>{days.map(date => <tr key={date}><th scope="row">{day(date)}</th>{series.map(({ platform, points }) =>
        <td key={platform}>{count(points.find(([item]) => item === date)?.[1])}</td>)}</tr>)}</tbody>
    </table></div></details>
  </figure>;
}
