import { Go } from '../../../go';
import { notFound } from 'next/navigation';
import { change, count, moment, percent } from '../../../youtube/format';
import { PLATFORMS, episodeName, nameOf, rate, times } from '../../format';
import { LineChart } from '../../charts';
import { loadPlatforms } from '../../load';
import { pictures } from '../../parts';
import { Thumb } from '../../thumb';
import { Panel, Shell } from '../../shell';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Video on one platform | Katha & Kahini', robots: { index: false, follow: false } };

export default async function PostPage({ params }: { params: Promise<{ platform: string; id: string }> }) {
  const { platform, id } = await params;
  const { report, missing } = await loadPlatforms(`/admin/analytics/${platform}/${id}`);
  if (!report) return <Shell><p className="alert" role="status">{missing}</p></Shell>;
  const row = report.videos.find(item => item.platform === platform && item.id === id);
  if (!row) notFound();
  const place = PLATFORMS[row.platform];
  const twins = episodeName(row) ? report.videos.filter(item => item !== row && item.series === row.series && item.episode === row.episode) : [];
  const typical = report.platforms.find(item => item.platform === row.platform)?.typical;
  const facts: [string, string][] = [
    ['Likes', count(row.likes)], ['Comments', count(row.comments)], ['Shares', count(row.shares)], ['Saves', count(row.saves)], ['Accounts reached', count(row.reach)],
    ['Like-to-audience ratio', times(row.like_to_audience)], ['Average watch', row.avg_seconds == null ? '–' : `${row.avg_seconds.toFixed(1)}s`],
    ['Average part watched', percent(row.avg_percent)], ['Left in first 3 seconds', row.skip_rate == null ? '–' : `${Math.round(row.skip_rate)}%`],
    ['Views that became engaged views', percent(row.engaged)], [row.platform === 'youtube' ? 'Subscribers gained' : 'Followers gained', count(row.gained)],
  ];

  return <Shell page="/videos">
    <div className="dash-head video-head" data-platform={row.platform}><Thumb src={pictures(report.videos)(row)} large /><div><Go className="back" href="/admin/analytics/videos">Every video</Go>
      <h1>{nameOf(row)}</h1>{episodeName(row) && <p className="verdict">{row.title}</p>}</div>
      <p className="fresh"><a href={row.url}>Open on {place}</a><small>Published {moment(row.published * 1000)} IST{row.duration ? `, ${Math.round(row.duration)} seconds` : ''}</small></p></div>
    <div className="tallies four">
      <div className="tally"><h2>Views</h2><strong>{count(row.views)}</strong><p>{place}&rsquo;s typical video has {count(typical)}</p></div>
      <div className="tally"><h2>Views, last 24 hours</h2><strong>{change(row.gain24)}</strong><p>{row.gain24 == null ? 'Needs a day of readings' : 'Since the reading a day earlier'}</p></div>
      <div className="tally"><h2>Like rate</h2><strong>{rate(row.like_rate)}</strong><p>Likes ÷ views</p></div>
      <div className="tally"><h2>Engagement rate</h2><strong>{rate(row.engagement_rate)}</strong><p>(Likes + comments) ÷ views</p></div>
    </div>
    <div className="grid">
      <Panel title="Views over time" className="span-8"><LineChart label="Views by day" legend={false} series={[{ platform: row.platform, points: row.trail }]} /></Panel>
      <Panel title="Same episode elsewhere" className="span-4">{twins.length ? <ol className="ranked">{twins.map(item => <li key={item.platform + item.id} data-platform={item.platform}>
        <Go href={`/admin/analytics/${item.platform}/${item.id}`}><span className="key">{PLATFORMS[item.platform]}</span><small>{rate(item.like_rate)} liked</small></Go><b>{count(item.views)}</b></li>)}</ol>
        : <p className="blank">No other upload was matched. Matching needs the series and episode number in the caption.</p>}
        {row.platform === 'youtube' && <p className="foot"><Go href={`/admin/youtube/${row.id}`}>See where YouTube viewers leave</Go></p>}</Panel>
      <Panel title="All figures" className="span-12"><dl className="facts-grid">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <p className="foot">A dash means {place} does not give this figure, or has not released it yet.</p></Panel>
    </div>
  </Shell>;
}
