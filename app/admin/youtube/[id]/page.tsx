import { notFound } from 'next/navigation';
import { StudioHeader } from '../../studio-header';
import { change, count, day, moment, percent, watched, type Moment } from '../format';
import { loadReport } from '../load';
import { DayBars, ShareBars, Verdict } from '../parts';
import { RetentionChart } from './retention-chart';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Video analysis | Katha & Kahini', robots: { index: false, follow: false } };

function Facts({ title, rows }: { title: string; rows: [string, string][] }) {
  return <section className="report"><h2>{title}</h2><dl className="facts">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></section>;
}

function Moments({ title, verb, list }: { title: string; verb: string; list: Moment[] }) {
  if (!list.length) return null;
  return <><h3>{title}</h3><ol className="moments">{list.map(item => <li key={item.point}>
    <strong>{item.second.toFixed(1)}s</strong><span>{percent(item.lost)} {verb}</span>
    <span>{item.line ? <><span lang="hi">{item.line.hindi}</span><small>{item.line.visual}</small></> : 'Line not known'}</span>
  </li>)}</ol></>;
}

export default async function VideoAnalysis({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { report, missing } = await loadReport(`/admin/youtube/${id}`);
  const header = <StudioHeader><a href="/admin/youtube">YouTube analysis</a><a href="/admin/analytics">All platforms</a><a href="/admin">Audience analytics</a><a href="/">Watch site</a></StudioHeader>;
  if (!report) return <>{header}<main className="studio"><p className="notice" role="status">{missing}</p></main></>;
  const index = report.videos.findIndex(item => item.id === id);
  if (index < 0) notFound();
  const video = report.videos[index], newer = report.videos[index - 1], older = report.videos[index + 1];
  const curve = video.retention;

  return <>{header}<main className="studio">
    <div className="studio-head"><div>
      <h1>{video.label}</h1>
      {video.title !== video.label && <p>{video.title}</p>}
      <p>Published {moment(video.published)} IST, {Math.round(video.duration)} seconds. {video.deep_day ? `Audience data up to ${day(video.deep_day)}.` : 'Audience data has not arrived yet.'}</p>
    </div><a className="quiet" href={`https://www.youtube.com/watch?v=${video.id}`}>Watch on YouTube</a></div>

    <div className="metrics">
      <div className="metric"><strong>{count(video.live.views)}</strong><p>Views, {change(video.gain24)} in 24 hours</p></div>
      <div className="metric"><strong>{watched(video)}</strong><p>Average watched</p></div>
      <div className="metric"><strong>{percent(video.stay)}</strong><p>Views that became engaged views</p></div>
      <div className="metric"><strong>{change(video.gained)}</strong><p>Subscribers gained</p></div>
    </div>

    <section className="report"><h2>Biggest problem</h2><Verdict video={video} /></section>

    <section className="report"><h2>Where viewers leave</h2>
      {curve ? <>
        <p>{percent(curve.opening_loss)} leave in the first 3 seconds. {percent(curve.end)} are still there near the end.
          {curve.versus_similar != null && ` Retention is better than about ${percent(curve.versus_similar)} of similar-length YouTube videos.`}</p>
        <RetentionChart curve={curve.curve} duration={video.duration} drops={curve.drops} />
        <Moments title="Steepest drops" verb="leave" list={curve.drops} />
        <Moments title="Watched again" verb="more watching" list={curve.rewatched} />
        {!video.timed && <p>Spoken lines are not shown, because verified timings for this cut are missing.</p>}
        <details><summary>Show the numbers</summary><div className="table-scroll"><table>
          <thead><tr><th scope="col">Second</th><th scope="col">Still watching</th></tr></thead>
          <tbody>{curve.curve.filter((_, i) => i % 4 === 0).map(([second, value]) => <tr key={second}><th scope="row">{second.toFixed(1)}</th><td>{percent(value / curve.curve[0][1])}</td></tr>)}</tbody>
        </table></div></details>
      </> : <p>YouTube has not shared enough data.</p>}
    </section>

    <div className="two">
      <Facts title="Watching" rows={[['Views in audience data', count(video.views)], ['Engaged views', count(video.engaged)],
        ['Average watch time', video.avg_seconds == null ? '–' : `${video.avg_seconds}s`], ['Views in first 3 days', count(video.first_days)]]} />
      <Facts title="Result" rows={[['Likes', count(video.live.likes)], ['Comments', count(video.live.comments)], ['Shares', count(video.shares)],
        ['Playlist adds', count(video.playlists)], ['Subscribers lost', count(video.lost)]]} />
      <ShareBars title="Where views came from" rows={video.traffic} kind="traffic" />
      <ShareBars title="Devices" rows={video.devices} kind="devices" />
      <ShareBars title="Age" rows={[...video.ages]} kind="ages" />
      <ShareBars title="Gender" rows={video.genders} kind="genders" />
      <ShareBars title="Cities" rows={video.cities} kind="cities" />
      <ShareBars title="Countries" rows={video.countries} kind="countries" />
      <ShareBars title="Subscribers" rows={video.followers} kind="followers" />
      <section className="report"><h2>Search terms</h2>{video.search.length ? <dl className="facts">{video.search.slice(0, 8).map(([term, views]) =>
        <div key={term}><dt>{term}</dt><dd>{count(views)}</dd></div>)}</dl> : <p>YouTube has not shared enough data.</p>}</section>
    </div>

    {video.days.length > 1 && <section className="report"><h2>Views by day</h2>
      <DayBars label="Views by day" days={video.days.map(([date, views]) => ({ day: date, views, text: `${day(date)}: ${count(views)} views` }))} />
      <div className="plot-labels"><span>{day(video.days[0][0])}</span><span>{day(video.days.at(-1)![0])}</span></div>
    </section>}

    <nav className="pager" aria-label="Other videos">
      {older ? <a href={`/admin/youtube/${older.id}`}>Older: {older.label}</a> : <span />}
      {newer && <a href={`/admin/youtube/${newer.id}`}>Newer: {newer.label}</a>}
    </nav>
  </main></>;
}
