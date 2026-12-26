import { notFound } from 'next/navigation';
import { change, count, day, moment } from '../../youtube/format';
import { timings } from '../audience';
import { LineChart, StackedBars } from '../charts';
import { KEYS, PLATFORMS, nameOf, rate, signedRate, times } from '../format';
import { calendar, publishedDay, spread, top } from '../insights';
import { loadPlatforms } from '../load';
import { Evidence, Ranked, SeriesPanel, Thumb, WeekdayPanel, pictures } from '../parts';
import { Head, Panel, Shell } from '../shell';
import { TimingCharts } from '../timing';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Platform report | Katha & Kahini', robots: { index: false, follow: false } };

const MISSING = {
  youtube: 'YouTube releases watch time and daily views 2 to 3 days late.',
  instagram: 'Instagram gives whole-day views only, so hours are measured here.',
  facebook: 'Facebook hides watch time and reach until its login is renewed with the read_insights permission.',
};

export default async function PlatformPage({ params }: { params: Promise<{ platform: string }> }) {
  const key = (await params).platform;
  const platform = KEYS.find(item => item === key);
  if (!platform) notFound();
  const { report, missing } = await loadPlatforms(`/admin/analytics/${platform}`), name = PLATFORMS[platform];
  if (!report) return <Shell page={`/${platform}`}><h1>{name}</h1><p className="alert" role="status">{missing}</p></Shell>;
  const item = report.platforms.find(part => part.platform === platform)!, videos = report.videos.filter(row => row.platform === platform), picture = pictures(report.videos);
  const best = top(videos, 'views', 6), movers = top(videos, 'gain24', 6), days = calendar({ [platform]: report.daily[platform] ?? [] }, publishedDay(report.at));
  const signals = report.recommendations.filter(part => part.title.includes(name) || part.why.includes(name)), window = item.window, hours = Math.round((report.at - report.from) / 3600);
  const facts: [string, string, string][] = [
    ['Uploaded', count(item.uploads?.length), 'videos in this period'], ['Views gained', change(window?.views), 'views now − at the start'], ['Growth', signedRate(window?.growth), 'views gained ÷ views at the start'],
    ['Like rate', rate(window?.like_rate), 'likes gained ÷ views gained'], ['Engagement rate', rate(window?.engagement_rate), '(likes + comments) ÷ views gained'],
    ['Like-to-audience', times(window?.like_to_audience), 'likes gained ÷ followers'], ['New followers', change(window?.followers), 'followers now − at the start'],
  ];
  return <Shell page={`/${platform}`}>
    <Head title={`${name} report`} report={report}>{MISSING[platform]}</Head>
    <section className="banner" data-platform={platform}><div><h2>Total views</h2><strong>{count(item.totals?.views)}</strong><p>{count(item.videos)} videos{item.periods?.day ? `, ${change(item.periods.day.views)} views in 24 hours` : ''}</p></div>
      <dl>{([[platform === 'youtube' ? 'Subscribers' : 'Followers', count(item.followers)], ['Typical video', count(item.typical)], ['Like rate', rate(item.totals?.like_rate)], ['Engagement rate', rate(item.totals?.engagement_rate)], ['Likes', count(item.totals?.likes)], ['Comments', count(item.totals?.comments)], ['Shares', count(item.totals?.shares)], ['Recent trend', item.trend == null ? 'Too few' : signedRate(item.trend)]] as const).map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="banner-art" aria-hidden="true">{best.slice(0, 3).map(row => <Thumb key={row.id} src={picture(row)} large />)}</div></section>
    <div className="grid">
      <Panel title="Views by day" note={days.length ? `Best day: ${day(days.reduce((a, b) => (b.values[platform] ?? 0) > (a.values[platform] ?? 0) ? b : a).key)}` : undefined} className="span-8 tall-chart">
        {days.length ? <StackedBars columns={days} shown={[platform]} label={`${name} views by day`} dates /> : <p className="blank">{name} gives no past daily figures. This chart starts once two days have been saved here.</p>}</Panel>
      <Panel title={`Last ${hours} hours`} note={`${moment(report.from * 1000)} to ${moment(report.at * 1000)}`} className="span-4">
        <table className="measures"><tbody>{facts.map(([label, value, how]) => <tr key={label}><th scope="row">{label}<small>{how}</small></th><td>{value}</td></tr>)}</tbody></table>
        {!window && <p className="foot">A dash means there is no earlier reading to compare with yet. It never means zero.</p>}</Panel>
    </div>
    <h2 className="part">When your {name} audience is active</h2>
    <TimingCharts timings={timings(report).filter(part => part.platform === platform)} />
    <h2 className="part">What works on {name}</h2>
    <div className="grid">
      <Panel title="Most viewed" className="span-6" side={<a className="more" href={`/admin/analytics/videos?platform=${platform}&sort=views`}>See all</a>}><Ranked rows={best} field="views" picture={picture} /></Panel>
      <Panel title="Gaining now" note="Views in the last 24 hours" className="span-6">{movers.length ? <Ranked rows={movers} field="gain24" picture={picture} /> : <p className="blank">This list needs a day of {name} readings.</p>}</Panel>
      <Panel title="Typical views by week" note="Middle video of each publishing week" className="span-6"><LineChart label={`${name} typical views by week`} prefix="Week of " legend={false} series={[{ platform, points: report.weeks[platform] ?? [] }]} /></Panel>
      <Panel title="How far videos travel" note="Number of videos in each range of views" className="span-6"><StackedBars columns={spread(videos)} shown={[platform]} label={`${name} videos by views`} unit="videos" /></Panel>
      <SeriesPanel videos={videos} only={platform} className="span-4" /><WeekdayPanel videos={videos} only={platform} className="span-4" />
      <Panel title={`Advice for ${name}`} className="span-4">{signals.length ? <ul className="signals">{signals.map(part => <li key={part.title}><h3>{part.title}</h3><p>{part.why} {part.action}</p><Evidence level={part.evidence} note={`${part.n} videos`} /></li>)}</ul>
        : <p className="blank">No pattern on {name} is strong enough to advise on today.</p>}</Panel>
    </div>
  </Shell>;
}
