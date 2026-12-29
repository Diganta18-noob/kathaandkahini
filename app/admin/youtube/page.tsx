import { Go } from '../go';
import type { ReactNode } from 'react';
import { StackedBars } from '../analytics/charts';
import { calendar, publishedDay } from '../analytics/insights';
import { Panel, Shell } from '../analytics/shell';
import { Thumb } from '../analytics/thumb';
import { ageOf, capital, change, count, day, evidenceOf, moment, percent, seriesOf, watched, type Finding, type Video } from './format';
import { loadReport } from './load';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'YouTube deep dive | Katha & Kahini', robots: { index: false, follow: false } };

const PAGE = '/admin/youtube', LATE = 3 * 3_600_000; // The agent reports hourly.
const filters = [[undefined, 'All'], ['mahabharata', 'Mahabharata'], ['ramayana', 'Ramayana'], ['other', 'Other']] as const;
const cover = (video: Video) => [`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`];
/** The upload title without the episode name and hashtags that follow it. */
const titleOf = (video: Video) => video.title.split(' | ')[0];

function VideoList({ videos, value, text }: { videos: Video[]; value: (video: Video) => number; text: (video: Video) => string }) {
  const most = Math.max(...videos.map(value), 1);
  return <ol className="ranked">{videos.map(video => <li key={video.id} data-platform="youtube"><Thumb src={cover(video)} />
    <Go href={`${PAGE}/${video.id}`}><span className="key">{video.label}</span><small>{titleOf(video)}</small></Go>
    <b>{text(video)}</b><i style={{ inlineSize: `${Math.max(0.5, value(video) / most * 100)}%` }} /></li>)}</ol>;
}

function PatternItem({ finding }: { finding: Finding }) {
  return <li><h3>{finding.topic}</h3><p>{finding.text ??
    `${capital(finding.best!)} leads with ${finding.best_value} ${finding.unit} (${finding.best_n} videos). ${capital(finding.other!)} has ${finding.other_value} (${finding.other_n} videos).`}</p></li>;
}

export default async function YouTubeAnalysis({ searchParams }: { searchParams: Promise<{ series?: string }> }) {
  const { report, missing } = await loadReport(PAGE);
  const asked = (await searchParams).series;
  if (!report) return <Shell page={PAGE}><h1>YouTube deep dive</h1><p className="alert" role="status">{missing}</p></Shell>;

  const { channel, gains, videos, findings, days, usual, latest } = report;
  const sent = report.at * 1000, now = Date.now();
  const series = filters.find(([key]) => key === asked)?.[0], rows = seriesOf(videos, series);
  const focus = videos.find(video => video.id === report.focus);
  // YouTube's channel counter runs behind its video counters, so the videos are added up as on the other pages.
  const total = videos.reduce((all, video) => all + video.live.views, 0);
  const columns = calendar({ youtube: days.map(item => [item.day, item.views]) }, publishedDay(report.at));
  const best = days.length ? days.reduce((a, b) => b.views > a.views ? b : a) : undefined, lastDay = days.at(-1);
  const joined = days.reduce((all, item) => all + (item.subscribersGained ?? 0), 0);
  const growing = videos.filter(video => (video.gain24 ?? 0) > 0).sort((a, b) => b.gain24! - a.gain24!).slice(0, 5);
  const judged = videos.filter(video => video.verdict.confidence !== 'none' && video.avg_pct != null).sort((a, b) => b.avg_pct! - a.avg_pct!);
  const ranks = judged.length >= 6;
  const facts: [string, ReactNode][] = [['Views in 24 hours', change(gains.day)], ['Subscribers', count(channel.subscribers)], ['Videos', count(videos.length)],
    [lastDay ? `Views on ${day(lastDay.day)}` : 'Latest full day', <>{count(lastDay?.views)}{usual != null && <small> usually {count(usual)}</small>}</>]];

  return <Shell page={PAGE}>
    <div className="dash-head"><div><h1>YouTube deep dive</h1>
      <p className="verdict">What holds your YouTube viewers, and where they leave. {latest ? `Watch figures run up to ${day(latest)}, because YouTube releases them 2 to 3 days late.` : 'Watch figures have not arrived yet.'}</p></div>
      <p className="fresh">Updated {moment(sent)} IST<small>New report every hour</small></p></div>
    {now - sent > LATE && <p className="alert" role="status">This report is from {ageOf(sent, now)}. The YouTube agent normally sends one every hour, so it may have stopped.</p>}

    <section className="banner" data-platform="youtube"><div><h2>Total views</h2><strong>{count(total)}</strong><p>All videos added together</p></div>
      <dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="banner-art" aria-hidden="true">{growing.slice(0, 3).map(video => <Thumb key={video.id} src={cover(video)} large />)}</div></section>

    <div className="grid">
      <Panel title="Views by day" note={best && `Best day: ${day(best.day)}, ${count(best.views)} views. ${count(joined)} subscribers gained from ${day(days[0].day)} to ${day(lastDay!.day)}.`} className={focus ? 'span-8 wide tall-chart' : 'tall-chart'}>
        {columns.length ? <><StackedBars columns={columns} shown={['youtube']} label="YouTube views by day" dates />
          <p className="foot">{lastDay && lastDay.day < publishedDay(report.at) && `Days after ${day(lastDay.day)} are empty because YouTube has not released them yet. `}Days follow Pacific time, so they start at about 1:30 pm IST.</p></>
          : <p className="blank">YouTube has not given daily figures yet.</p>}</Panel>
      {focus && <Panel title={`Fix next: ${focus.label}`} note={titleOf(focus)} className="span-4 wide" side={<Go className="more" href={`${PAGE}/${focus.id}`}>Full report</Go>}>
        <div className="fix"><Thumb src={cover(focus)} large /><div><h3>{focus.verdict.problem}</h3><p>{evidenceOf(focus.verdict.evidence)}</p></div></div>
        <p className="fix-try"><strong>Try this</strong>{focus.verdict.change}</p>
        {focus.verdict.confidence !== 'none' && <p className="foot">{capital(focus.verdict.confidence)} confidence. Where viewers leave is measured. The reason is a likely explanation.</p>}</Panel>}

      <Panel title="Gaining now" note="Views in the last 24 hours" className={ranks ? 'span-4' : ''}>
        {growing.length ? <VideoList videos={growing} value={video => video.gain24!} text={video => change(video.gain24)} /> : <p className="blank">No new views in the last 24 hours.</p>}</Panel>
      {ranks && <><Panel title="Hold viewers best" note="Share of the video an average viewer sees" className="span-4"><VideoList videos={judged.slice(0, 5)} value={video => video.avg_pct!} text={watched} /></Panel>
        <Panel title="Lose viewers most" note="Share of the video an average viewer sees" className="span-4"><VideoList videos={judged.slice(-5).reverse()} value={video => video.avg_pct!} text={watched} /></Panel></>}
    </div>

    {findings.length > 0 && <Panel title="Patterns so far" note="Typical values for small groups. They show a pattern, not a cause.">
      <ul className="signals across">{findings.map(finding => <PatternItem key={finding.topic} finding={finding} />)}</ul></Panel>}

    <div id="videos"><Panel title="Every video" note={`${count(rows.length)} ${rows.length === 1 ? 'video' : 'videos'}, newest first`} side={<nav className="segments" aria-label="Series">{filters.map(([key, name]) =>
      <Go key={name} href={`${PAGE}${key ? `?series=${key}` : ''}#videos`} aria-current={key === series ? 'page' : undefined}>{name}</Go>)}</nav>}>
      <div className="scroll tall" tabIndex={0} role="region" aria-label="Every video"><table className="posts">
        <thead><tr><th scope="col">Video</th><th scope="col">Views</th><th scope="col">24 hours</th><th scope="col">Watched</th><th scope="col">Stayed</th><th scope="col">Biggest problem</th></tr></thead>
        <tbody>{rows.map(video => <tr key={video.id} data-platform="youtube">
          <th scope="row"><Thumb src={cover(video)} /><Go href={`${PAGE}/${video.id}`}><span className="key">{video.label}</span><small>{titleOf(video)}</small></Go></th>
          <td>{count(video.live.views)}</td><td>{change(video.gain24)}</td><td>{watched(video)}</td><td>{percent(video.stay)}</td><td>{video.verdict.problem}</td>
        </tr>)}</tbody></table></div>
      {!rows.length && <p className="blank">No videos in this series yet.</p>}
      <p className="foot">Watched is the share of the video an average viewer sees; replays can push it above 100%. Stayed is the share of views that became engaged views. A dash means YouTube has not released the figure yet.</p>
    </Panel></div>
  </Shell>;
}
