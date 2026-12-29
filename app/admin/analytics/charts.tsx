'use client';

import { Go } from '../go';
import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { count, day } from '../youtube/format';
import { KEYS, PLATFORMS, rate, scale, type PlatformKey } from './format';
import { short, type Column } from './insights';

export type Series = { platform: PlatformKey; points: [day: string, value: number, n?: number][] };
type Point = { id: string; platform: PlatformKey; name: string; views: number; engagement: number };

const arrow = (event: KeyboardEvent, length: number, set: (next: (now?: number) => number) => void) => {
  const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!by) return;
  event.preventDefault();
  set(now => Math.min(length - 1, Math.max(0, (now ?? (by > 0 ? -1 : length)) + by)));
};
const Levels = ({ ticks, y, text = short }: { ticks: number[]; y: (n: number) => number; text?: (n: number) => string }) =>
  ticks.map(tick => <span key={tick} className="level" style={{ top: `${y(tick)}%` }}><b>{text(tick)}</b></span>);
/** Sits beside the pointer and turns to the other side near the right edge. */
const Tip = ({ x, title, children }: { x: number; title: string; children: ReactNode }) =>
  <div className={`tip${x > 55 ? ' tip-left' : ''}`} style={{ left: `${x}%` }} role="status"><strong>{title}</strong>{children}</div>;
const TipRow = ({ platform, value }: { platform: PlatformKey; value: string }) => <span data-platform={platform}><em>{PLATFORMS[platform]}</em>{value}</span>;

/** At most `most` labels, evenly spaced and always including the last one. */
function every(length: number, most: number) {
  const gap = Math.ceil(length / most);
  return (i: number) => (length - 1 - i) % gap === 0;
}

export function StackedBars({ columns, shown = KEYS, label, unit = 'views', dates = false, labels = dates ? 7 : 12 }: { columns: Column[]; shown?: PlatformKey[]; label: string; unit?: string; dates?: boolean; labels?: number }) {
  const [picked, setPicked] = useState<number>();
  const total = (column: Column) => shown.reduce((all, key) => all + Math.max(0, column.values[key] ?? 0), 0);
  const { top, ticks } = scale(Math.max(...columns.map(total), 1));
  const marked = every(columns.length, labels), name = (text: string) => dates ? day(text) : text;
  const column = picked === undefined ? undefined : columns[picked];
  return <div className="chart" role="img" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read each bar.`}
    onKeyDown={event => arrow(event, columns.length, setPicked)} onPointerLeave={() => setPicked(undefined)} onBlur={() => setPicked(undefined)}>
    <div className="plot-area"><Levels ticks={ticks} y={n => (1 - n / top) * 100} />
      <div className="stack-row">{columns.map((item, i) => <div key={item.key} className={picked === i ? 'on' : undefined} onPointerEnter={() => setPicked(i)}>
        <span>{shown.map(key => (item.values[key] ?? 0) > 0 && <i key={key} data-platform={key} style={{ height: `${item.values[key]! / top * 100}%` }} />)}</span></div>)}</div>
      {column && <Tip x={(picked! + 0.5) / columns.length * 100} title={name(column.label)}>
        {shown.map(key => <TipRow key={key} platform={key} value={column.values[key] == null ? 'No figure' : count(column.values[key])} />)}
        {shown.length > 1 && <span className="tip-total"><em>Total {unit}</em>{shown.some(key => column.values[key] != null) ? count(total(column)) : 'No figure'}</span>}</Tip>}
    </div>
    <div className="axis" aria-hidden="true">{columns.map((item, i) => <span key={item.key}>{marked(i) && <b>{name(item.label)}</b>}</span>)}</div>
  </div>;
}

/** One line per platform on one shared scale. */
export function LineChart({ series, label, prefix = '', legend = true }: { series: Series[]; label: string; prefix?: string; legend?: boolean }) {
  const days = [...new Set(series.flatMap(item => item.points.map(([date]) => date)))].sort();
  const [picked, setPicked] = useState<number>();
  if (days.length < 2) return <p className="blank">This chart needs two days of readings. It fills in as reports arrive.</p>;
  const { top, ticks } = scale(Math.max(...series.flatMap(item => item.points.map(([, value]) => value))));
  const first = Date.parse(days[0]), span = Date.parse(days.at(-1)!) - first;
  const x = (date: string) => (Date.parse(date) - first) / span * 100, y = (value: number) => (1 - value / top) * 100;
  function move(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect(), at = (event.clientX - box.left) / box.width * 100;
    setPicked(days.reduce((best, date, i) => Math.abs(x(date) - at) < Math.abs(x(days[best]) - at) ? i : best, 0));
  }
  const shown = picked === undefined ? undefined : days[picked], marked = every(days.length, 7);
  return <div className="line-chart">
    {legend && <ul className="legend">{series.map(({ platform }) => <li key={platform} data-platform={platform}>{PLATFORMS[platform]}</li>)}</ul>}
    <div className="chart" role="img" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read each point.`}
      onKeyDown={event => arrow(event, days.length, setPicked)} onBlur={() => setPicked(undefined)}>
      <div className="plot-area" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setPicked(undefined)}><Levels ticks={ticks} y={y} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{series.map(({ platform, points }) => <g key={platform} data-platform={platform}>
          {series.length === 1 && points.length > 1 && <polygon points={`${x(points[0][0])},100 ${points.map(([date, value]) => `${x(date)},${y(value)}`).join(' ')} ${x(points.at(-1)![0])},100`} />}
          <polyline points={points.map(([date, value]) => `${x(date)},${y(value)}`).join(' ')} vectorEffect="non-scaling-stroke" /></g>)}</svg>
        {shown && <i className="cursor" style={{ left: `${x(shown)}%` }} />}
        {series.flatMap(({ platform, points }) => points.filter(([date], i) => shown ? date === shown : i === points.length - 1).map(([date, value]) =>
          <i key={platform + date} className="dot" data-platform={platform} style={{ left: `${x(date)}%`, top: `${y(value)}%` }} />))}
        {shown && <Tip x={x(shown)} title={prefix + day(shown)}>{series.map(({ platform, points }) => {
          const point = points.find(([date]) => date === shown);
          return point && <TipRow key={platform} platform={platform} value={count(point[1]) + (point[2] == null ? '' : ` (${point[2]} ${point[2] === 1 ? 'video' : 'videos'})`)} />;
        })}</Tip>}
      </div>
      <div className="axis axis-points" aria-hidden="true">{days.map((date, i) => marked(i) && <b key={date} style={{ left: `${x(date)}%` }}>{day(date)}</b>)}</div>
    </div>
  </div>;
}

const VIEWS = { daily: 'Daily views', published: 'By publish date', total: 'Running total' } as const;
const NOTES = {
  daily: 'Views received each day. YouTube releases a day 2 to 3 days late. Facebook and YouTube days follow Pacific time, so they start at about 1:30 pm IST.',
  published: 'Views so far, placed on the day each video was published. All three platforms have this.',
  total: 'All views on the channel at the last reading of each day.',
};
const RANGES = [[14, '14 days'], [30, '30 days'], [0, 'All']] as const;

/** The main chart: three ways to see views over time, with a range and platforms that can be hidden. */
export function Trend({ daily, published, totals }: { daily: Column[]; published: Column[]; totals: Series[] }) {
  const [view, setView] = useState<keyof typeof VIEWS>('daily');
  const [range, setRange] = useState(30);
  const [hidden, setHidden] = useState<PlatformKey[]>([]);
  const shown = KEYS.filter(key => !hidden.includes(key));
  const all = view === 'published' ? published : daily, columns = range ? all.slice(-range) : all;
  const sums = view === 'total' ? KEYS.map(key => totals.find(item => item.platform === key)?.points.at(-1)?.[1] ?? null)
    : KEYS.map(key => columns.some(item => item.values[key] != null) ? columns.reduce((sum, item) => sum + (item.values[key] ?? 0), 0) : null);
  const toggle = (key: PlatformKey) => setHidden(now => now.includes(key) ? now.filter(item => item !== key) : now.length === KEYS.length - 1 ? now : [...now, key]);
  return <section className="panel-box trend">
    <header><div className="tabs" role="group" aria-label="What to show">{(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map(key =>
      <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}>{VIEWS[key]}</button>)}</div>
      {view !== 'total' && <div className="segments" role="group" aria-label="Date range">{RANGES.map(([days, name]) =>
        <button key={days} type="button" aria-pressed={range === days} onClick={() => setRange(days)}>{name}</button>)}</div>}</header>
    <div className="trend-keys" role="group" aria-label="Platforms">{KEYS.map((key, i) => <button key={key} type="button" data-platform={key} aria-pressed={!hidden.includes(key)} onClick={() => toggle(key)}>
      <span>{PLATFORMS[key]}</span><strong>{sums[i] == null ? '–' : count(sums[i])}</strong></button>)}</div>
    {view === 'total' ? <LineChart label="Total views by day" legend={false} series={totals.filter(item => shown.includes(item.platform))} />
      : <StackedBars columns={columns} shown={shown} label={VIEWS[view]} dates />}
    <p className="foot">{NOTES[view]}</p>
  </section>;
}

/** Each dot is one video. The views axis grows tenfold per step, because a few videos are far ahead. */
export function Scatter({ points }: { points: Point[] }) {
  const [picked, setPicked] = useState<Point>();
  const low = 50, decades = Math.log10(Math.max(...points.map(point => point.views), 1000) * 1.3 / low);
  const x = (views: number) => Number((Math.log10(views / low) / decades * 100).toFixed(2)); // Rounded, so the server and the browser agree.
  const { top, ticks } = scale(Math.max(...points.map(point => point.engagement * 100)));
  const y = (value: number) => (1 - value / top) * 100;
  return <div className="chart scatter"><div className="plot-area" onPointerLeave={() => setPicked(undefined)}><Levels ticks={ticks} y={y} text={n => `${n}%`} />
    {points.map(point => <Go key={point.platform + point.id} tabIndex={-1} href={`/admin/analytics/${point.platform}/${point.id}`} aria-label={point.name} data-platform={point.platform}
      onPointerEnter={() => setPicked(point)} style={{ left: `${x(point.views)}%`, top: `${y(point.engagement * 100)}%` }} />)}
    {picked && <Tip x={x(picked.views)} title={picked.name}><TipRow platform={picked.platform} value={`${count(picked.views)} views`} /><span><em>Engagement rate</em>{rate(picked.engagement)}</span></Tip>}
  </div><div className="axis axis-points" aria-hidden="true">{[100, 1000, 10_000, 100_000].filter(n => x(n) <= 100).map(n => <b key={n} style={{ left: `${x(n)}%` }}>{short(n)}</b>)}</div></div>;
}
