import { notFound } from 'next/navigation';
import { StudioHeader } from '../../../studio-header';
import { change, count, moment, percent } from '../../../youtube/format';
import { PLATFORMS, episodeName, nameOf, rate, times } from '../../format';
import { LineChart } from '../../line-chart';
import { loadPlatforms } from '../../load';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Video on one platform | Katha & Kahini', robots: { index: false, follow: false } };

export default async function PostPage({ params }: { params: Promise<{ platform: string; id: string }> }) {
  const { platform, id } = await params;
  const { report, missing } = await loadPlatforms(`/admin/analytics/${platform}/${id}`);
  const header = <StudioHeader><a href="/admin/analytics">All platforms</a><a href="/admin/youtube">YouTube analysis</a><a href="/">Watch site</a></StudioHeader>;
  if (!report) return <>{header}<main className="studio"><p className="notice" role="status">{missing}</p></main></>;
  const row = report.videos.find(item => item.platform === platform && item.id === id);
  if (!row) notFound();
  const place = PLATFORMS[row.platform];
  const twins = episodeName(row) ? report.videos.filter(item => item !== row && item.series === row.series && item.episode === row.episode) : [];
  const typical = report.platforms.find(item => item.platform === row.platform)?.typical;
  const facts: [string, string][] = [
    ['Likes', count(row.likes)], ['Comments', count(row.comments)], ['Shares', count(row.shares)], ['Saves', count(row.saves)], ['Accounts reached', count(row.reach)],
    ['Like-to-audience ratio', times(row.like_to_audience)], ['Average watch', row.avg_seconds == null ? '–' : `${row.avg_seconds.toFixed(1)}s`],
    ['Average part watched', percent(row.avg_percent)], ['Left in first 3 seconds', row.skip_rate == null ? '–' : `${Math.round(row.skip_rate)}%`],
    ['Views that became engaged views', percent(row.engaged)], ['Subscribers gained', count(row.gained)],
  ];

  return <>{header}<main className="studio analytics">
    <div className="studio-head"><div>
      <h1>{nameOf(row)}</h1>{episodeName(row) && <p>{row.title}</p>}
      <p>{place}, published {moment(row.published * 1000)} IST{row.duration ? `, ${Math.round(row.duration)} seconds` : ''}.</p>
    </div><a className="quiet" href={row.url}>Open on {place}</a></div>
    <div className="metrics">
      <div className="metric"><strong>{count(row.views)}</strong><p>Views. {place}&rsquo;s typical video has {count(typical)}</p></div>
      <div className="metric"><strong>{change(row.gain24)}</strong><p>Views in 24 hours</p></div>
      <div className="metric"><strong>{rate(row.like_rate)}</strong><p>Like rate</p></div>
      <div className="metric"><strong>{rate(row.engagement_rate)}</strong><p>Engagement rate</p></div>
    </div>
    <section className="report"><h2>Views over time</h2><LineChart label="Views by day" series={[{ platform: row.platform, points: row.trail }]} /></section>
    <div className="two">
      <section className="report"><h2>All figures</h2><dl className="facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <p className="small">A dash means {place} does not give this figure, or has not released it yet.</p></section>
      <section className="report"><h2>Same episode elsewhere</h2>{twins.length ? <ul className="uploads">{twins.map(item => <li key={item.platform + item.id} data-platform={item.platform}>
        <a href={`/admin/analytics/${item.platform}/${item.id}`}>{PLATFORMS[item.platform]}</a><span>{count(item.views)} views, {rate(item.like_rate)} liked</span></li>)}</ul>
        : <p>No other upload was matched. Matching needs the series and episode number in the caption.</p>}
        {row.platform === 'youtube' && <p><a href={`/admin/youtube/${row.id}`}>See where YouTube viewers leave</a></p>}</section>
    </div>
  </main></>;
}
