import { Go } from '../../go';
import { notFound } from 'next/navigation';
import { StackedBars } from '../../analytics/charts';
import { calendar } from '../../analytics/insights';
import { Panel, Shell } from '../../analytics/shell';
import { Thumb } from '../../analytics/thumb';
import { capital, change, count, day, evidenceOf, moment, percent, shares, watched, type Moment, type Shares } from '../format';
import { loadReport } from '../load';
import { RetentionChart } from './retention-chart';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Video analysis | Katha & Kahini', robots: { index: false, follow: false } };

const PAGE = '/admin/youtube', NOTHING = <p className="blank">YouTube has not shared enough data.</p>;

function ShareBars({ title, rows, kind }: { title: string; rows: Shares; kind: string }) {
  const list = shares(rows, kind);
  return <Panel title={title} className="span-4">{list.length ? <ul className="shares">{list.map(({ name, share }) => <li key={name}>
    <span>{name}</span><b>{percent(share)}</b><i style={{ inlineSize: `${Math.max(1, share * 100)}%` }} /></li>)}</ul> : NOTHING}</Panel>;
}

function Moments({ title, verb, list }: { title: string; verb: string; list: Moment[] }) {
  if (!list.length) return null;
  return <div><h3>{title}</h3><ol className="moments">{list.map(item => <li key={item.point}>
    <strong>{item.second.toFixed(1)}s</strong><span>{percent(item.lost)} {verb}</span>
    <span>{item.line ? <><span lang="hi">{item.line.hindi}</span><small>{item.line.visual}</small></> : 'Line not known'}</span></li>)}</ol></div>;
}

export default async function VideoAnalysis({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { report, missing } = await loadReport(`${PAGE}/${id}`);
  if (!report) return <Shell page={PAGE}><h1>Video analysis</h1><p className="alert" role="status">{missing}</p></Shell>;
  const index = report.videos.findIndex(item => item.id === id);
  if (index < 0) notFound();
  const video = report.videos[index], newer = report.videos[index - 1], older = report.videos[index + 1];
  const curve = video.retention, { problem, evidence, change: advice, confidence } = video.verdict;
  const days = calendar({ youtube: video.days }, video.days.at(-1)?.[0] ?? '');
  const facts: [string, string][] = [['Views in watch figures', count(video.views)], ['Engaged views', count(video.engaged)], ['Average watch time', video.avg_seconds == null ? '–' : `${video.avg_seconds}s`],
    ['Views in first 3 days', count(video.first_days)], ['Likes', count(video.live.likes)], ['Comments', count(video.live.comments)], ['Shares', count(video.shares)], ['Playlist adds', count(video.playlists)], ['Subscribers lost', count(video.lost)]];

  return <Shell page={PAGE}>
    <div className="dash-head video-head" data-platform="youtube"><Thumb src={[`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`]} large /><div><Go className="back" href={PAGE}>YouTube deep dive</Go>
      <h1>{video.label}</h1>{video.title !== video.label && <p className="verdict">{video.title}</p>}</div>
      <p className="fresh"><a href={`https://www.youtube.com/watch?v=${video.id}`}>Watch on YouTube</a><small>Published {moment(video.published)} IST, {Math.round(video.duration)} seconds</small>
        <small>{video.deep_day ? `Watch figures up to ${day(video.deep_day)}` : 'Watch figures have not arrived yet'}</small></p></div>

    <div className="tallies four">
      <div className="tally"><h2>Views</h2><strong>{count(video.live.views)}</strong><p>{change(video.gain24)} in 24 hours</p></div>
      <div className="tally"><h2>Average watched</h2><strong>{watched(video)}</strong><p>Replays can push it above 100%</p></div>
      <div className="tally"><h2>Stayed</h2><strong>{percent(video.stay)}</strong><p>Views that became engaged views</p></div>
      <div className="tally"><h2>Subscribers gained</h2><strong>{change(video.gained)}</strong><p>From this video</p></div>
    </div>

    <div className="grid" data-platform="youtube">
      <Panel title="Where viewers leave" className="span-8 wide" note={curve && `${percent(curve.opening_loss)} leave in the first 3 seconds. ${percent(curve.end)} are still there near the end.${curve.versus_similar == null ? '' : ` Retention is better than about ${percent(curve.versus_similar)} of similar-length YouTube videos.`}`}>
        {curve ? <><RetentionChart curve={curve.curve} duration={video.duration} drops={curve.drops} />
          <details><summary>Show the numbers</summary><div className="scroll"><table className="seconds">
            <thead><tr><th scope="col">Second</th><th scope="col">Still watching</th></tr></thead>
            <tbody>{curve.curve.filter((_, i) => i % 4 === 0).map(([second, value]) => <tr key={second}><th scope="row">{second.toFixed(1)}</th><td>{percent(value / curve.curve[0][1])}</td></tr>)}</tbody>
          </table></div></details></> : NOTHING}</Panel>
      <Panel title="Biggest problem" className="span-4 wide"><div className="fix-text"><h3>{problem}</h3><p>{evidenceOf(evidence)}</p></div>
        <p className="fix-try"><strong>Try this</strong>{advice}</p>
        {confidence !== 'none' && <p className="foot">{capital(confidence)} confidence. Where viewers leave is measured. The reason is a likely explanation.</p>}</Panel>
      {curve && (curve.drops.length > 0 || curve.rewatched.length > 0) && <Panel title="Key moments" note={video.timed ? 'The numbered drops are marked on the chart above' : 'Spoken lines are not shown, because verified timings for this cut are missing.'}>
        <div className="moment-lists"><Moments title="Steepest drops" verb="leave" list={curve.drops} /><Moments title="Watched again" verb="more watching" list={curve.rewatched} /></div></Panel>}
      {days.length > 1 && <Panel title="Views by day"><StackedBars columns={days} shown={['youtube']} label="Views by day" dates /></Panel>}
      <Panel title="All figures"><dl className="facts-grid">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <p className="foot">A dash means YouTube has not released the figure yet.</p></Panel>
      <ShareBars title="Where views came from" rows={video.traffic} kind="traffic" />
      <ShareBars title="Devices" rows={video.devices} kind="devices" />
      <ShareBars title="Subscribers" rows={video.followers} kind="followers" />
      <ShareBars title="Age" rows={video.ages} kind="ages" />
      <ShareBars title="Gender" rows={video.genders} kind="genders" />
      <ShareBars title="Countries" rows={video.countries} kind="countries" />
      <ShareBars title="Cities" rows={video.cities} kind="cities" />
      <Panel title="Search terms" note="Views from each search" className="span-8">{video.search.length ? <table><tbody>{video.search.slice(0, 8).map(([term, views]) => <tr key={term}><th scope="row">{term}</th><td>{count(views)}</td></tr>)}</tbody></table> : NOTHING}</Panel>
    </div>

    <nav className="pager" aria-label="Other videos">
      {older ? <Go className="act" href={`${PAGE}/${older.id}`}>Older: {older.label}</Go> : <span />}
      {newer && <Go className="act" href={`${PAGE}/${newer.id}`}>Newer: {newer.label}</Go>}
    </nav>
  </Shell>;
}
