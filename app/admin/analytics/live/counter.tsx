'use client';

import { Go } from '../../go';
import { useEffect, useRef, useState } from 'react';
import { change, count } from '../../youtube/format';
import { StackedBars } from '../charts';
import { PLATFORMS, episodeName, nameOf, names } from '../format';
import { Thumb } from '../thumb';
import { Legend, Panel } from '../shell';
import { STOPPED, ago, clockTime, columnsOf, together, type LiveViews, type Rising } from './live';
import { LiveMap } from './map';

const POLL = 10_000; // Oracle sends every 30 seconds.

/** Rolls from the last real reading to the new one. It never runs ahead of a reading. */
function Rolling({ value }: { value: number | null }) {
  const [shown, setShown] = useState(value), from = useRef(value);
  useEffect(() => {
    const start = from.current;
    from.current = value;
    let frame = 0;
    const begun = performance.now(), still = start === null || value === null || start === value || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = (time: number) => {
      const part = still ? 1 : Math.min(1, Math.max(0, (time - begun) / 900));
      setShown(part === 1 ? value : Math.round(start! + (value! - start!) * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{count(shown)}</>;
}

export function LiveCounter({ first, started, shorts, covers }: { first: LiveViews | null; started: number; shorts: Record<string, string>; covers: Record<string, string> }) {
  const [data, setData] = useState(first), [now, setNow] = useState(started), [problem, setProblem] = useState<'offline' | 'signin'>();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, stopped = false, ahead = 0, misses = 0;
    async function load() {
      clearTimeout(timer);
      if (document.hidden) return; // A hidden tab asks for nothing.
      try {
        const response = await fetch('/admin/analytics/live/data', { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
        if (stopped) return;
        if (response.status === 401) return setProblem('signin');
        if (!response.ok) throw new Error();
        const next: { data: LiveViews | null; now: number } = await response.json();
        if (stopped) return;
        ahead = next.now - Date.now() / 1000;
        misses = 0;
        setData(next.data);
        setProblem(undefined);
      } catch {
        if (stopped) return;
        if (++misses >= 3) setProblem('offline');
      }
      setNow(Math.floor(Date.now() / 1000 + ahead));
      clearTimeout(timer);
      timer = setTimeout(load, POLL);
    }
    load(); // The page may have been prepared a few minutes ago, so it asks for the newest reading at once.
    const clock = setInterval(() => { if (!document.hidden) setNow(Math.floor(Date.now() / 1000 + ahead)); }, 1000);
    document.addEventListener('visibilitychange', load);
    return () => { stopped = true; clearTimeout(timer); clearInterval(clock); document.removeEventListener('visibilitychange', load); };
  }, []);

  if (!data) return <><h1>Live views</h1><p className="alert" role="status">The first live reading has not arrived yet. This page fills in by itself.</p></>;
  const late = now - data.at > STOPPED, live = !late && !problem && data.platforms.every(item => item.ok);
  const all = together(data.platforms, 'views'), five = together(data.platforms, 'five'), hour = together(data.platforms, 'hour'), today = together(data.platforms, 'today');
  const begun = Math.max(0, ...data.platforms.map(item => item.since ?? 0)), partDay = data.platforms.some(item => item.since && clockTime(item.since) !== '12:00 am');
  const without = (missing: typeof all.missing) => missing.length === data.platforms.length ? 'Still measuring' : missing.length ? `Without ${names(missing)}` : 'All three platforms';

  const picture = (row: Rising) => {
    const id = row.platform === 'youtube' ? row.id : shorts[episodeName(row) ?? ''];
    return [covers[row.platform + row.id], id && `https://i.ytimg.com/vi/${id}/hqdefault.jpg`].filter(link => !!link) as string[];
  };

  return <>
    <div className="dash-head"><div><h1>Live views</h1><p className="verdict">Real counts from all three platforms, read all day and night. The page updates by itself.</p></div>
      <p className="fresh"><span className="live-state" data-live={live}>{live ? 'Live' : late || problem ? 'Paused' : 'Partly delayed'}</span><small>Last reading {ago(data.at, now)}</small></p></div>
    {problem === 'signin' && <p className="alert" role="status">Your sign-in has ended. <Go href="/admin/sign-in?returnTo=/admin/analytics/live">Sign in again</Go> to continue.</p>}
    {problem === 'offline' && <p className="alert" role="status">This page cannot reach the website right now. It keeps trying, and the figures below are from {clockTime(data.at)}.</p>}
    {late && !problem && <p className="alert" role="status">The live counter has not reported since {clockTime(data.at)}. The figures below are from then.</p>}

    <LiveMap data={data} stopped={late || problem !== undefined} picture={picture} />

    <section className="live-total"><div><h2>Total views</h2><strong><Rolling value={all.value} /></strong><p>{without(all.missing)}, {count(data.platforms.reduce((sum, item) => sum + (item.videos ?? 0), 0))} videos</p></div>
      <dl>{([['Last 5 minutes', five], ['Last hour', hour], [partDay ? `Today since ${clockTime(begun)}` : 'Today', today]] as const).map(([name, item]) =>
        <div key={name}><dt>{name}</dt><dd key={item.value} className="tick">{change(item.value)}</dd><small>{without(item.missing)}</small></div>)}</dl></section>

    <div className="heroes">{data.platforms.map(item => <section key={item.platform} className="hero-card hero-time" data-platform={item.platform}>
      <h2>{PLATFORMS[item.platform]}</h2><strong><Rolling value={item.views} /></strong>
      <p>{item.read_at ? `${item.ok ? 'Read' : 'Delayed. Last read'} ${ago(item.read_at, now)}` : 'Not read yet'}</p>
      <dl>{([['5 minutes', item.five], ['1 hour', item.hour], ['Today', item.today]] as const).map(([name, value]) => <div key={name}><dt>{name}</dt><dd key={value} className="tick">{change(value)}</dd></div>)}</dl>
    </section>)}</div>

    <div className="grid">
      <Panel title="Views arriving" note="New views in each 5 minutes, last 2 hours" side={<Legend />} className="span-7 wide tall-chart">
        <StackedBars columns={columnsOf(data.buckets)} label="New views in each 5 minutes" unit="new views" labels={5} />
        <p className="foot">Platforms refresh their own counts in steps, so views often arrive in jumps. Empty time was not measured.</p></Panel>
      <Panel title="Gaining now" note="Most new views in the last hour" className="span-5 wide">
        {data.rising.length ? <ol className="ranked">{data.rising.map(row => <li key={row.platform + row.id} data-platform={row.platform}><Thumb src={picture(row)} />
            <a href={row.url} target="_blank" rel="noreferrer"><span className="key">{nameOf(row)}</span><small>{PLATFORMS[row.platform]}, {count(row.views)} views in total</small></a>
            <b>{change(row.hour)}</b><i style={{ inlineSize: `${Math.max(0.5, row.hour / data.rising[0].hour * 100)}%` }} /></li>)}</ol>
          : <p className="blank">No new views have been measured in the last hour.</p>}</Panel>
    </div>
  </>;
}
