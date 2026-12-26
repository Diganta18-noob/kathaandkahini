import { FEW, clock, span, strength, timings } from '../audience';
import { PLATFORMS } from '../format';
import { loadPlatforms } from '../load';
import { Evidence } from '../parts';
import { Head, Panel, Shell } from '../shell';
import { TimingCharts } from '../timing';
import { count } from '../../youtube/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Audience timing | Katha & Kahini', robots: { index: false, follow: false } };

export default async function Audience() {
  const { report, missing } = await loadPlatforms('/admin/analytics/audience');
  if (!report) return <Shell page="/audience"><h1>Audience timing</h1><p className="alert" role="status">{missing}</p></Shell>;
  const all = timings(report), ready = all.slice(1).filter(item => item.profile.peak);
  return <Shell page="/audience">
    <Head title="Audience timing" report={report}>When people watch and like your videos through the day, and which upload hours have worked. All times are India time.</Head>
    <div className="heroes">{all.slice(1).map(({ platform, profile, best }) => platform !== 'all' && <section key={platform} className="hero-card hero-time" data-platform={platform}>
      <h2>{PLATFORMS[platform]}</h2>{profile.peak ? <><strong>{span(profile.peak.from, profile.peak.to)}</strong><p>busiest hours, {Math.round(profile.peak.share * 100)}% of a day&rsquo;s views</p></>
        : <><strong>Measuring</strong><p>busiest hours need one full day of hourly readings</p></>}
      <dl><div><dt>Best upload hour so far</dt><dd>{best ? clock(best.hour) : '–'}</dd></div><div><dt>Typical views there</dt><dd>{count(best?.typical)}</dd></div><div><dt>Videos there</dt><dd>{count(best?.n)}</dd></div></dl>
    </section>)}</div>
    <TimingCharts timings={all} />
    <Panel title="What to do with this">
      <ul className="signals across">
        {ready.map(({ platform, profile, best }) => platform !== 'all' && <li key={platform}><h3>{PLATFORMS[platform]}: test an upload at {clock(profile.peak!.from - 1)}</h3>
          <p>That is one hour before its busiest stretch. {best ? `Compare it with ${clock(best.hour)}, your best hour so far, over at least ${FEW} videos each.` : ''} This is a suggestion only. No schedule has been changed.</p>
          <Evidence level={strength(profile.days)} note={`${profile.days} full ${profile.days === 1 ? 'day' : 'days'} of hours`} /></li>)}
        <li><h3>Read these hours with care</h3><p>Views arrive when a platform chooses to show a video, not only when people are free. A Short can peak many hours after its upload, even the next day. The pattern becomes trustworthy after about three weeks.</p></li>
        {ready.length < 3 && <li><h3>Some platforms are still being measured</h3><p>{all.slice(1).filter(item => !item.profile.peak).map(item => PLATFORMS[item.platform as keyof typeof PLATFORMS]).join(' and ')} will show busiest hours after the first full day of hourly readings.</p></li>}
      </ul></Panel>
  </Shell>;
}
