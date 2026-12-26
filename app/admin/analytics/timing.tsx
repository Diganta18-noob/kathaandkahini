'use client';

import { useState, type CSSProperties } from 'react';
import { count, day } from '../youtube/format';
import { FEW, clock, span, type Timing } from './audience';
import { KEYS, PLATFORMS } from './format';

const MODES = { share: 'When people watch', likes: 'When people like' } as const;
type Bar = { hour: number; value: number | null; text: string; strong: boolean; faint?: boolean };

function Hours({ bars, label }: { bars: Bar[]; label: string }) {
  const [picked, setPicked] = useState<number>();
  const top = Math.max(...bars.map(bar => bar.value ?? 0)) || 1, bar = picked === undefined ? undefined : bars[picked];
  return <div className="hours" role="img" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read each hour.`} onPointerLeave={() => setPicked(undefined)} onBlur={() => setPicked(undefined)}
    onKeyDown={event => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (by) { event.preventDefault(); setPicked(now => ((now ?? (by > 0 ? -1 : 24)) + by + 24) % 24); }
    }}>
    <div className="hours-plot">{bars.map((item, i) => <div key={item.hour} className={`${item.strong ? 'strong' : ''}${item.faint ? ' faint' : ''}${picked === i ? ' on' : ''}`} onPointerEnter={() => setPicked(i)}>
      <i style={{ height: `${(item.value ?? 0) / top * 100}%` }} /></div>)}
      {bar && <div className={`tip${picked! > 12 ? ' tip-left' : ''}`} style={{ left: `${(picked! + 0.5) / 24 * 100}%` }} role="status"><strong>{span(bar.hour, bar.hour + 1)}</strong>{bar.text}</div>}</div>
    <div className="hours-axis" aria-hidden="true">{bars.map(item => <span key={item.hour}>{item.hour % 3 === 0 && <b>{clock(item.hour)}</b>}</span>)}</div>
  </div>;
}

/** Audience hours, a day-by-hour map and upload hours, for one platform at a time. */
export function TimingCharts({ timings }: { timings: Timing[] }) {
  const [key, setKey] = useState(timings[0].platform), [mode, setMode] = useState<keyof typeof MODES>('share');
  const { profile, grid, slots, best } = timings.find(item => item.platform === key)!;
  const name = key === 'all' ? 'all platforms' : PLATFORMS[key];
  const inPeak = (hour: number) => !!profile.peak && (hour - profile.peak.from + 24) % 24 < profile.peak.to - profile.peak.from;
  const liked = [...profile.hours].filter(item => item.likes != null).sort((a, b) => b.likes! - a.likes!).slice(0, 3).map(item => item.hour);
  const known = KEYS.filter(item => timings.find(part => part.platform === item)?.profile.days);
  const wait = <p className="blank">{name === 'all platforms' ? 'No platform' : name} has no full day of hourly readings yet. Neither Instagram nor Facebook gives past hours, so they are measured here from now on. The first full day fills this in.</p>;
  return <div className="timing" data-platform={key}>
    {timings.length > 1 && <div className="segments big" role="group" aria-label="Platform">{timings.map(item => <button key={item.platform} type="button" aria-pressed={item.platform === key} data-platform={item.platform} onClick={() => setKey(item.platform)}>
      {item.platform === 'all' ? 'All together' : <span className="key">{PLATFORMS[item.platform]}</span>}</button>)}</div>}
    <section className="panel-box"><header><div className="tabs" role="group" aria-label="What to show">{(Object.keys(MODES) as (keyof typeof MODES)[]).map(item =>
      <button key={item} type="button" aria-pressed={mode === item} onClick={() => setMode(item)}>{MODES[item]}</button>)}</div>
      {profile.peak && mode === 'share' && <p className="answer">Busiest <strong>{span(profile.peak.from, profile.peak.to)}</strong> {Math.round(profile.peak.share * 100)}% of a day&rsquo;s views</p>}
      {profile.days > 0 && mode === 'likes' && liked.length > 0 && <p className="answer">Most likes per view at <strong>{clock(liked[0])}</strong></p>}</header>
      {profile.days ? <Hours label={`${MODES[mode]} on ${name}`} bars={profile.hours.map(item => mode === 'share'
        ? { hour: item.hour, value: item.share, strong: inPeak(item.hour), text: `${((item.share ?? 0) * 100).toFixed(1)}% of the day, ${count(item.views)} views on average` }
        : { hour: item.hour, value: item.likes, strong: liked.includes(item.hour), text: item.likes == null ? 'Too few views to judge' : `${item.likes.toFixed(1)} likes for every 1,000 views` })} /> : wait}
      <p className="foot">{mode === 'share' ? 'Share of a day’s views that arrives in each hour, India time. Every full day counts the same, so one viral day cannot decide it.' : 'Likes gained for every 1,000 views gained in the same hour. The three best hours are bright.'}
        {profile.days > 0 && ` Based on ${profile.days} full ${profile.days === 1 ? 'day' : 'days'}${key === 'all' ? ` from ${known.map(item => PLATFORMS[item]).join(' and ')}` : ''}.`}</p></section>
    <div className="grid">
      <section className="panel-box span-7"><header><div><h2>Hour by hour, day by day</h2><p>Views gained in each hour. Brighter means a larger part of that day</p></div></header>
        {grid.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Views by day and hour"><div className="map">{grid.map(({ day: date, cells }) => {
          const most = Math.max(...cells.map(value => value ?? 0), 1);
          return <div key={date}><b>{day(date)}</b>{cells.map((value, hour) => <i key={hour} title={`${day(date)}, ${span(hour, hour + 1)}: ${value == null ? 'not measured' : `${count(value)} views`}`} data-empty={value == null || undefined} style={{ '--heat': Math.max(0, value ?? 0) / most } as CSSProperties} />)}</div>;
        })}<div className="map-axis" aria-hidden="true"><b />{Array.from({ length: 24 }, (_, hour) => <span key={hour}>{hour % 3 === 0 && clock(hour)}</span>)}</div></div></div> : wait}
        <p className="foot">Empty boxes were not measured, or have not happened yet.</p></section>
      <section className="panel-box span-5"><header><div><h2>Your upload hours</h2><p>Typical views by the hour a video was published</p></div>{best && <p className="answer">Best so far <strong>{clock(best.hour)}</strong></p>}</header>
        <Hours label={`Typical views by upload hour on ${name}`} bars={slots.map(item => ({ hour: item.hour, value: item.typical, strong: item.hour === best?.hour, faint: item.n < FEW,
          text: item.n ? `${count(item.typical)} typical views, ${item.n} ${item.n === 1 ? 'video' : 'videos'}` : 'Never uploaded at this hour' }))} />
        <p className="foot">Faint bars have fewer than {FEW} videos, so they cannot be the best hour. Upload hours changed over time, so part of the difference may be the episode and not the hour.{key === 'all' && ' Choose one platform to see its best hour, because the platforms get very different views.'}</p></section>
    </div>
  </div>;
}
