import { Go } from './go';
import { keep } from '@/lib/fresh-report';
import { env, usesVercelAuth } from '@/lib/runtime';
import { notFound } from 'next/navigation';
import { getChatGPTUser, requireChatGPTUser } from '../chatgpt-auth';
import { episodes } from '../episodes';
import { scale } from './analytics/format';
import { short } from './analytics/insights';
import { Panel, Shell } from './analytics/shell';
import { count, day as dayName } from './youtube/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Website plays | Katha & Kahini', robots: { index: false, follow: false } };
const DAY = 86_400_000;
const ranges = [7, 30, 90];

type EpisodeRow = { episode: string; starts: number; finishes: number; totalProgress: number };
type DayRow = { day: string; starts: number };

/** Kept for a minute. A copy older than ten minutes is not shown. */
const plays = (days: number, cutoff: number) => keep(`plays:${days}:${cutoff}`, async () => {
  if (!env.DB) throw new Error('Missing analytics database');
  const [episodeStats, dailyStats] = await env.DB.batch<EpisodeRow | DayRow>([
    env.DB.prepare(`SELECT episode, COUNT(*) starts, SUM(progress=100) finishes,
      SUM(progress) totalProgress FROM watches WHERE started_at>=? GROUP BY episode`).bind(cutoff),
    env.DB.prepare(`SELECT date(started_at/1000,'unixepoch') day, COUNT(*) starts
      FROM watches WHERE started_at>=? GROUP BY day`).bind(cutoff),
  ]);
  return { grouped: episodeStats.results as EpisodeRow[], daily: dailyStats.results as DayRow[] };
}, { fresh: 60, limit: 600 }).get();

export default async function Admin({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const user = usesVercelAuth ? await requireChatGPTUser('/admin') : await getChatGPTUser();
  if (!user || !env.ADMIN_EMAIL || user.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) notFound();

  const requested = Number((await searchParams).days);
  const days = ranges.includes(requested) ? requested : 30;
  const today = Math.floor(Date.now() / DAY) * DAY;
  const cutoff = today - (days - 1) * DAY;
  let grouped: EpisodeRow[] = [];
  let daily: DayRow[] = [];
  let unavailable = false;
  try {
    ({ grouped, daily } = await plays(days, cutoff));
  } catch {
    unavailable = true;
  }

  const rows = episodes.map(episode => ({
    ...episode,
    ...(grouped.find(row => row.episode === episode.id) ?? { starts: 0, finishes: 0, totalProgress: 0 }),
  }));
  const starts = rows.reduce((sum, row) => sum + row.starts, 0);
  const finishes = rows.reduce((sum, row) => sum + row.finishes, 0);
  const progress = rows.reduce((sum, row) => sum + row.totalProgress, 0);
  const percent = (value: number, count: number) => count ? Math.round(value / count) + '%' : '–';
  const chart = Array.from({ length: days }, (_, i) => {
    const date = new Date(cutoff + i * DAY).toISOString().slice(0, 10);
    return { date, count: daily.find(row => row.day === date)?.starts ?? 0 };
  });
  const { top, ticks } = scale(Math.max(1, ...chart.map(day => day.count)));
  const gap = Math.ceil(days / 7);
  const tallies = [['Plays started', count(starts), 'Someone pressed play'], ['Plays finished', count(finishes), 'At least 95% was watched'],
    ['Completion rate', percent(finishes * 100, starts), 'Finished ÷ started'], ['Average part watched', percent(progress, starts), 'Recorded at 25%, 50%, 75% and the end']];
  const csv = ['Episode,Starts,Completed,Completion rate,Average milestone',
    ...rows.map(row => [row.title, row.starts, row.finishes, percent(row.finishes * 100, row.starts), percent(row.totalProgress, row.starts)].join(',')),
  ].join('\n');

  return <Shell page="/admin">
    <div className="dash-head"><div><h1>Website plays</h1><p className="verdict">Plays of the films hosted on this website. YouTube plays are in the <Go className="more" href="/admin/youtube">YouTube deep dive</Go>.</p></div>
      <nav className="segments" aria-label="Date range">{ranges.map(range => <Go key={range} href={`/admin?days=${range}`} aria-current={range === days ? 'page' : undefined}>{range} days</Go>)}</nav></div>
    {unavailable ? <p className="alert" role="status">Website plays are temporarily unavailable. Reload to try again.</p> : <>
      <div className="tallies four">{tallies.map(([name, value, note]) => <div key={name} className="tally"><h2>{name}</h2><strong>{value}</strong><p>{note}</p></div>)}</div>
      <Panel title="Plays by day" note={`${dayName(chart[0].date)} to ${dayName(chart.at(-1)!.date)}, UTC days`}>
        {starts ? <div className="chart site-plays" role="img" aria-label={chart.map(item => `${dayName(item.date)}: ${item.count} plays`).join('; ')}>
          <div className="plot-area">{ticks.filter(Number.isInteger).map(tick => <span key={tick} className="level" style={{ top: `${(1 - tick / top) * 100}%` }}><b>{short(tick)}</b></span>)}
            <div className="stack-row">{chart.map(item => <div key={item.date} title={`${dayName(item.date)}: ${item.count}`}><span>{item.count > 0 && <i style={{ height: `${item.count / top * 100}%` }} />}</span></div>)}</div></div>
          <div className="axis" aria-hidden="true">{chart.map((item, i) => <span key={item.date}>{(days - 1 - i) % gap === 0 && <b>{dayName(item.date)}</b>}</span>)}</div>
        </div> : <p className="blank">Nobody has played a film on the website in these {days} days. Plays appear here as they happen.</p>}</Panel>
      <Panel title="Every film" side={<a className="more" download={`kahini-${days}-days.csv`} href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)}>Export CSV</a>}>
        <div className="scroll"><table className="films">
          <thead><tr><th scope="col">Film</th><th scope="col">Started</th><th scope="col">Finished</th><th scope="col">Completion rate</th><th scope="col">Average part watched</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}><th scope="row">{row.title}</th><td>{row.starts}</td><td>{row.finishes}</td><td>{percent(row.finishes * 100, row.starts)}</td><td>{percent(row.totalProgress, row.starts)}</td></tr>)}</tbody>
        </table></div>
        <p className="foot">Counts cover this website&rsquo;s own player only. A dash means there are no plays to work it out from.</p></Panel>
    </>}
  </Shell>;
}
