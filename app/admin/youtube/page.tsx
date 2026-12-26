import { StudioHeader } from '../studio-header';
import { ageOf, change, count, day, moment, percent, seriesOf, watched, type Video } from './format';
import { loadReport } from './load';
import { DayBars, Pattern, Verdict } from './parts';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'YouTube analysis | Katha & Kahini', robots: { index: false, follow: false } };

const filters = [[undefined, 'All'], ['mahabharata', 'Mahabharata'], ['ramayana', 'Ramayana'], ['other', 'Other']] as const;
const LATE = 3 * 3_600_000; // The agent reports hourly.

function Ranking({ title, videos }: { title: string; videos: Video[] }) {
  return <section className="report"><h2>{title}</h2><ol className="ranking">{videos.map(video => <li key={video.id}>
    <a href={`/admin/youtube/${video.id}`}>{video.label}</a><span>{watched(video)}</span>
  </li>)}</ol></section>;
}

export default async function YouTubeAnalysis({ searchParams }: { searchParams: Promise<{ series?: string }> }) {
  const { report, missing } = await loadReport('/admin/youtube');
  const asked = (await searchParams).series;
  const header = <StudioHeader><a href="/admin/analytics">All platforms</a><a href="/admin">Audience analytics</a><a href="/admin/publishing">Publishing desk</a><a href="/">Watch site</a></StudioHeader>;
  if (!report) return <>{header}<main className="studio">
    <div className="studio-head"><h1>YouTube analysis</h1></div><p className="notice" role="status">{missing}</p>
  </main></>;

  const { channel, gains, videos, findings, days, usual, latest } = report;
  const sent = report.at * 1000, now = Date.now();
  const series = filters.find(([key]) => key === asked)?.[0];
  const focus = videos.find(video => video.id === report.focus);
  const lastDay = days.at(-1);
  const growing = videos.filter(video => (video.gain24 ?? 0) > 0).sort((a, b) => b.gain24! - a.gain24!).slice(0, 5);
  const judged = videos.filter(video => video.verdict.confidence !== 'none' && video.avg_pct != null).sort((a, b) => b.avg_pct! - a.avg_pct!);

  return <>{header}<main className="studio">
    <div className="studio-head"><div>
      <h1>YouTube analysis</h1>
      <p>Updated {moment(sent)} IST. {latest ? `Audience data runs up to ${day(latest)}, because YouTube releases it 2–3 days late.` : 'Audience data has not arrived yet.'}</p>
    </div></div>
    {now - sent > LATE && <p className="notice late" role="status">This report is from {ageOf(sent, now)}. The YouTube agent normally sends one every hour, so it may have stopped.</p>}

    <div className="metrics">
      <div className="metric"><strong>{count(channel.views)}</strong><p>Channel views</p></div>
      <div className="metric"><strong>{change(gains.day)}</strong><p>Views in 24 hours</p></div>
      <div className="metric"><strong>{count(channel.subscribers)}</strong><p>Subscribers</p></div>
      <div className="metric"><strong>{count(lastDay?.views)}</strong><p>{lastDay ? `Views on ${day(lastDay.day)}` : 'Latest full day'}{usual != null && `, usually ${count(usual)}`}</p></div>
    </div>

    {focus && <section className="report" aria-labelledby="focus">
      <div className="report-head"><h2 id="focus">Fix next: {focus.label}</h2><a className="quiet" href={`/admin/youtube/${focus.id}`}>Full report</a></div>
      <Verdict video={focus} />
    </section>}

    {days.length > 0 && <section className="report"><h2>Views by day</h2>
      <DayBars label="Channel views by day" days={days.map(item => ({ day: item.day, views: item.views,
        text: `${day(item.day)}: ${count(item.views)} views, ${change(item.subscribersGained ?? 0)} subscribers` }))} />
      <div className="plot-labels"><span>{day(days[0].day)}</span><span>{day(lastDay!.day)}</span></div>
    </section>}

    <div className="three">
      <section className="report"><h2>Growing most in 24 hours</h2>{growing.length ? <ol className="ranking">{growing.map(video => <li key={video.id}>
        <a href={`/admin/youtube/${video.id}`}>{video.label}</a><span>{change(video.gain24)}</span></li>)}</ol> : <p>No new views in the last 24 hours.</p>}</section>
      {judged.length >= 6 && <><Ranking title="Hold viewers best" videos={judged.slice(0, 5)} /><Ranking title="Lose viewers most" videos={judged.slice(-5).reverse()} /></>}
    </div>

    {findings.length > 0 && <section className="report"><h2>Patterns so far</h2>
      <ul className="patterns">{findings.map(finding => <Pattern key={finding.topic} finding={finding} />)}</ul>
      <p>These are typical values for small groups. They show a pattern, not a cause.</p>
    </section>}

    <section className="report" aria-labelledby="videos">
      <div className="report-head"><h2 id="videos">Every video</h2>
        <nav className="ranges" aria-label="Series">{filters.map(([key, name]) =>
          <a key={name} href={`/admin/youtube${key ? `?series=${key}` : ''}#videos`} aria-current={key === series ? 'page' : undefined}>{name}</a>)}</nav></div>
      <div className="table-scroll"><table className="video-table">
        <thead><tr><th scope="col">Video</th><th scope="col">Views</th><th scope="col">24 hours</th><th scope="col">Watched</th><th scope="col">Stayed</th><th scope="col">Biggest problem</th></tr></thead>
        <tbody>{seriesOf(videos, series).map(video => <tr key={video.id}>
          <th scope="row"><a href={`/admin/youtube/${video.id}`}>{video.label}</a></th>
          <td>{count(video.live.views)}</td><td>{change(video.gain24)}</td><td>{watched(video)}</td><td>{percent(video.stay)}</td><td>{video.verdict.problem}</td>
        </tr>)}</tbody>
      </table></div>
      <p>Watched is the share of the video an average viewer sees; replays can push it above 100%. Stayed is the share of views that became engaged views.</p>
    </section>
  </main></>;
}
