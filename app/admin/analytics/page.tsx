import { Go } from '../go';
import { change, count } from '../youtube/format';
import { span, timings } from './audience';
import { Trend } from './charts';
import { KEYS, PLATFORMS, nameOf, names, rate, type PlatformKey, type PlatformReport } from './format';
import { byPublishDay, calendar, publishedDay, sum, top } from './insights';
import { loadPlatforms } from './load';
import { Donut, Evidence, Ranked, Tally, pictures } from './parts';
import { Thumb } from './thumb';
import { Head, Panel, Shell } from './shell';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Analytics | Katha & Kahini', robots: { index: false, follow: false } };

/** The first thing the owner reads: who leads, who grows, in full sentences. */
function Verdict({ report }: { report: PlatformReport }) {
  const { leader, leader_typical, fastest, fastest_period, fastest_missing, rising } = report.comparison;
  const of = (key: PlatformKey) => report.platforms.find(item => item.platform === key)!;
  if (!leader) return null;
  return <><strong>{PLATFORMS[leader]} leads on total views.</strong>
    {leader_typical && leader_typical !== leader && ` ${PLATFORMS[leader_typical]} is the most reliable, with ${count(of(leader_typical).typical)} views on a typical video against ${count(of(leader).typical)}.`}
    {fastest ? ` ${PLATFORMS[fastest]} is growing fastest, up ${rate(of(fastest).periods![fastest_period!]!.growth)} in ${fastest_period === 'week' ? '7 days' : '24 hours'}.${fastest_missing.length ? ` ${names(fastest_missing)} cannot be compared yet.` : ''}`
      : rising && ` Recent videos improved most on ${PLATFORMS[rising]}, from ${count(of(rising).earlier_typical)} to ${count(of(rising).recent_typical)} views.`}</>;
}

export default async function Overview() {
  const { report, missing } = await loadPlatforms('/admin/analytics');
  if (!report) return <Shell page=""><h1>Overview</h1><p className="alert" role="status">{missing}</p></Shell>;
  const { videos, analysis } = report, picture = pictures(videos), today = publishedDay(report.at), hours = Math.round((report.at - report.from) / 3600);
  const views = sum(report, item => item.totals?.views), gained = sum(report, item => item.periods?.day?.views), followers = sum(report, item => item.followers);
  const joined = sum(report, item => item.periods?.day?.followers), likes = sum(report, item => item.totals?.likes), comments = sum(report, item => item.totals?.comments), uploads = sum(report, item => item.uploads?.length);
  const ratio = (part: number | null) => part == null || !views.total ? null : part / views.total;
  const only = (known: string[], left: string[]) => left.length ? `${known.join(' and ')} only` : 'All platforms';
  const when = timings(report);

  return <Shell page="">
    <Head title="Overview" report={report}><Verdict report={report} /></Head>
    <div className="heroes">{report.platforms.map(item => {
      const best = top(videos.filter(row => row.platform === item.platform), 'views', 1)[0];
      return <Go key={item.platform} className="hero-card" data-platform={item.platform} href={`/admin/analytics/${item.platform}`}>
        <h2>{PLATFORMS[item.platform]}</h2><strong>{count(item.totals?.views)}</strong><p>views{item.periods?.day && `, ${change(item.periods.day.views)} in 24 hours`}</p>
        <dl><div><dt>{item.platform === 'youtube' ? 'Subscribers' : 'Followers'}</dt><dd>{count(item.followers)}</dd></div><div><dt>Videos</dt><dd>{count(item.videos)}</dd></div><div><dt>Typical video</dt><dd>{count(item.typical)}</dd></div></dl>
        {best && picture(best).length > 0 && <figure><Thumb src={picture(best)} large /><figcaption>Top: {nameOf(best)}</figcaption></figure>}</Go>;
    })}</div>
    <div className="tallies five">
      <Tally name="All views" value={count(views.total)} parts={views.parts} note={`${count(videos.length)} videos on 3 platforms`} />
      <Tally name="Followers" value={count(followers.total)} parts={followers.parts} note={joined.known.length ? `${change(joined.total)} in 24 hours, ${only(joined.known, joined.missing)}` : 'Change needs a day of readings'} />
      <Tally name="Likes" value={count(likes.total)} parts={likes.parts} note={`${rate(ratio(likes.total))} of views`} />
      <Tally name="Comments" value={count(comments.total)} parts={comments.parts} note={`${rate(ratio((likes.total ?? 0) + (comments.total ?? 0)))} engagement rate`} />
      <Tally name={`Uploads, last ${hours} hours`} value={count(uploads.total)} parts={uploads.parts} note={report.platforms.map(item => `${PLATFORMS[item.platform]} ${count(item.uploads?.length)}`).join(', ')} />
    </div>
    <div className="grid">
      <Trend daily={calendar(report.daily, today)} published={calendar(byPublishDay(videos), today)}
        totals={KEYS.map(key => ({ platform: key, points: (report.totals[key] ?? []).map(([date, value]): [string, number] => [date, value]) })).filter(item => item.points.length > 0)} />
      <Panel title="Share of views" note="Where all views so far came from" className="span-4">{views.total ? <Donut parts={views.parts} total={views.total} /> : <p className="blank">No views have been read yet.</p>}</Panel>
      <Panel title="Gaining now" note={`Views in the last 24 hours. ${gained.known.length ? only(gained.known, gained.missing) : 'Needs a day of readings'}`} className="span-4" side={<Go className="more" href="/admin/analytics/videos?sort=gain24">See all</Go>}>
        {gained.known.length ? <Ranked rows={top(videos, 'gain24', 5)} field="gain24" picture={picture} /> : <p className="blank">This list needs a day of readings.</p>}</Panel>
      <Panel title="When people watch" note="Busiest three hours, India time" className="span-4" side={<Go className="more" href="/admin/analytics/audience">Full report</Go>}>
        <ul className="peaks">{when.slice(1).map(item => <li key={item.platform} data-platform={item.platform}><span className="key">{PLATFORMS[item.platform as PlatformKey]}</span>
          {item.profile.peak ? <strong>{span(item.profile.peak.from, item.profile.peak.to)}</strong> : <strong className="none">Measuring</strong>}
          <small>{item.profile.peak ? `${Math.round(item.profile.peak.share * 100)}% of a day’s views, from ${item.profile.days} full ${item.profile.days === 1 ? 'day' : 'days'}` : 'Needs one full day of hourly readings'}</small></li>)}</ul></Panel>
      {analysis && <Panel title="Do these first" className="span-4" side={<Go className="more" href="/admin/analytics/advice">All advice</Go>}>
        <ol className="advice single">{analysis.recommendations.slice(0, 3).map(item => <li key={item.priority}><h3>{item.title}</h3><p>{item.action}</p><Evidence level={item.evidence} /></li>)}</ol></Panel>}
    </div>
  </Shell>;
}
