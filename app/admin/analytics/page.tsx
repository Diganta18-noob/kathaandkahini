import type { ReactNode } from 'react';
import { StudioHeader } from '../studio-header';
import { ageOf, change, count, day, moment, percent } from '../youtube/format';
import { DayBars } from '../youtube/parts';
import { KEYS, PLATFORMS, SORTS, episodeName, nameOf, names, pick, rate, signedRate, times, type Platform, type PlatformKey, type PlatformReport, type SortKey } from './format';
import { LineChart } from './line-chart';
import { loadPlatforms } from './load';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'All platforms | Katha & Kahini', robots: { index: false, follow: false } };

const LATE = 14 * 3_600_000; // A report comes every 12 hours.
const RANGES = [14, 30, 90];
const SERIES = [[undefined, 'All'], ['mahabharata', 'Mahabharata'], ['ramayana', 'Ramayana'], ['other', 'Other']] as const;

type Query = { platform?: string; series?: string; sort?: string; days?: string };

function Bars({ title, note, rows }: { title: string; note: string; rows: { platform: PlatformKey; value: number | null | undefined; text: string }[] }) {
  const top = Math.max(...rows.map(row => row.value ?? 0), 0) || 1;
  return <section className="report"><h3>{title}</h3><ul className="bars platform-bars">{rows.map(({ platform, value, text }) => <li key={platform} data-platform={platform}>
    <span>{PLATFORMS[platform]}</span><span>{text}</span>{value != null && value > 0 && <i style={{ inlineSize: `${Math.max(0.5, value / top * 100)}%` }} />}
  </li>)}</ul><p className="small">{note}</p></section>;
}

/** The first thing the owner reads: who leads, who grows, in full sentences. */
function Verdict({ report }: { report: PlatformReport }) {
  const { leader, leader_typical, fastest, fastest_period, fastest_missing, rising, rising_missing } = report.comparison;
  const of = (key: PlatformKey) => report.platforms.find(item => item.platform === key)!;
  if (!leader) return <p>No platform has been read yet.</p>;
  return <div className="verdict">
    <p><strong>{PLATFORMS[leader]} leads</strong> with {count(of(leader).totals!.views)} views in total.
      {leader_typical && leader_typical !== leader && ` ${PLATFORMS[leader_typical]} is the most reliable: its typical video gets ${count(of(leader_typical).typical)} views, against ${count(of(leader).typical)} on ${PLATFORMS[leader]}.`}</p>
    <p>{fastest ? <><strong>{PLATFORMS[fastest]} is growing fastest</strong>, up {rate(of(fastest).periods![fastest_period!]!.growth)} in the last {fastest_period === 'week' ? '7 days' : '24 hours'}.
      {fastest_missing.length > 0 && ` ${names(fastest_missing)} cannot be compared yet.`}</>
      : <>Growth in total views can be compared after the next few readings.</>}
      {rising && ` Recent videos improved most on ${PLATFORMS[rising]}: the typical one went from ${count(of(rising).earlier_typical)} to ${count(of(rising).recent_typical)} views.`}
      {rising && rising_missing.length > 0 && ` ${names(rising_missing)} is too new for that comparison.`}</p>
  </div>;
}

export default async function Analytics({ searchParams }: { searchParams: Promise<Query> }) {
  const { report, missing } = await loadPlatforms('/admin/analytics');
  const query = await searchParams;
  const header = <StudioHeader><a href="/admin/youtube">YouTube analysis</a><a href="/admin">Website plays</a><a href="/admin/publishing">Publishing desk</a><a href="/">Watch site</a></StudioHeader>;
  if (!report) return <>{header}<main className="studio">
    <div className="studio-head"><h1>All platforms</h1></div><p className="notice" role="status">{missing}</p>
  </main></>;

  const platform = KEYS.find(key => key === query.platform), series = SERIES.find(([key]) => key === query.series)?.[0];
  const sort: SortKey = query.sort && query.sort in SORTS ? query.sort as SortKey : 'newest';
  const days = RANGES.includes(Number(query.days)) ? Number(query.days) : 30;
  const link = (next: Query, hash: string) => {
    const all = Object.entries({ platform, series, sort: sort === 'newest' ? undefined : sort, days: days === 30 ? undefined : String(days), ...next }).filter(([, value]) => value);
    return `/admin/analytics${all.length ? '?' + new URLSearchParams(all as [string, string][]) : ''}#${hash}`;
  };
  const now = Date.now(), at = report.at * 1000, rows = pick(report.videos, { platform, series, sort });
  const hours = Math.round((report.at - report.from) / 3600);
  const cutoff = new Date(at - days * 86_400_000).toISOString().slice(0, 10);
  const recent = <T extends [string, ...unknown[]]>(list: T[] | undefined) => (list ?? []).filter(([date]) => date >= cutoff);
  const analysis = report.analysis;

  const cells = (name: string, how: string, value: (item: Platform) => ReactNode) => <tr key={name}>
    <th scope="row">{name}<small>{how}</small></th>{report.platforms.map(item => <td key={item.platform}>{value(item)}</td>)}</tr>;

  return <>{header}<main className="studio analytics">
    <div className="studio-head"><div>
      <h1>All platforms</h1>
      <p>Updated {moment(at)} IST. A new report comes at 8 AM and 8 PM.</p>
    </div><nav className="jump" aria-label="On this page"><a href="#report">Latest report</a><a href="#compare">Compare</a><a href="#advice">What to do</a><a href="#videos">Every video</a></nav></div>
    {now - at > LATE && <p className="notice late" role="status">This report is from {ageOf(at, now)}. The 12-hour job may have stopped.</p>}
    {report.platforms.filter(item => !item.ok).map(item => <p key={item.platform} className="notice late" role="status">
      {PLATFORMS[item.platform]} could not be read in the last run ({item.note}). {item.read_at ? `Its figures are from ${moment(item.read_at * 1000)} IST.` : 'It has no figures yet.'}</p>)}

    <Verdict report={report} />

    <div className="three platform-cards">{report.platforms.map(item => <section key={item.platform} className="report" data-platform={item.platform}>
      <h2>{PLATFORMS[item.platform]}</h2>
      <p className="figure">{count(item.totals?.views)}<span>views</span></p>
      <dl className="facts">
        <div><dt>Last 24 hours</dt><dd>{item.periods?.day ? change(item.periods.day.views) : 'Not known yet'}</dd></div>
        <div><dt>{item.platform === 'youtube' ? 'Subscribers' : 'Followers'}</dt><dd>{count(item.followers)}{item.periods?.day?.followers ? ` (${change(item.periods.day.followers)})` : ''}</dd></div>
        <div><dt>Videos</dt><dd>{count(item.videos)}</dd></div>
        <div><dt>Typical video</dt><dd>{count(item.typical)} views</dd></div>
      </dl>
    </section>)}</div>

    <section className="report" id="report" aria-labelledby="report-title">
      <h2 id="report-title">Latest report: the last {hours} hours</h2>
      <p>{moment(report.from * 1000)} to {moment(at)} IST.</p>
      <div className="table-scroll"><table className="report-table">
        <thead><tr><th scope="col">Measure</th>{report.platforms.map(item => <th key={item.platform} scope="col">{PLATFORMS[item.platform]}</th>)}</tr></thead>
        <tbody>
          {cells('Episodes uploaded', 'Published in this period', item => count(item.uploads?.length))}
          {cells('Views gained', 'Views now − views at the start', item => change(item.window?.views))}
          {cells('Growth', 'Views gained ÷ views at the start', item => signedRate(item.window?.growth))}
          {cells('Like rate', 'Likes gained ÷ views gained', item => rate(item.window?.like_rate))}
          {cells('Engagement rate', '(Likes + comments gained) ÷ views gained', item => rate(item.window?.engagement_rate))}
          {cells('Like-to-audience ratio', 'Likes gained ÷ followers', item => times(item.window?.like_to_audience))}
          {cells('New followers', 'Followers now − followers at the start', item => change(item.window?.followers))}
        </tbody>
      </table></div>
      <p>A dash means the platform gave no figure, or there is no earlier reading to compare with. It never means zero.</p>
      {report.platforms.some(item => item.uploads?.length) && <><h3>Uploaded in this period</h3><ul className="uploads">{report.platforms.flatMap(item => (item.uploads ?? []).map(upload =>
        <li key={item.platform + upload.id} data-platform={item.platform}><a href={`/admin/analytics/${item.platform}/${upload.id}`}>{nameOf(upload)}</a><span>{PLATFORMS[item.platform]}, {moment(upload.published * 1000)}</span></li>))}</ul></>}
      {report.reports.length > 1 && <details><summary>Earlier reports</summary><div className="table-scroll"><table>
        <thead><tr><th scope="col">Report</th>{KEYS.map(key => <th key={key} scope="col">{PLATFORMS[key]}</th>)}</tr></thead>
        <tbody>{report.reports.slice(1).map(old => <tr key={old.at}><th scope="row">{moment(old.at * 1000)}</th>{KEYS.map(key => {
          const item = old.platforms.find(part => part.platform === key);
          return <td key={key}>{change(item?.window?.views)}<small>{item?.uploads == null ? 'uploads –' : `${item.uploads} uploaded`}, likes {rate(item?.window?.like_rate)}</small></td>;
        })}</tr>)}</tbody>
      </table></div></details>}
    </section>

    <section id="compare" aria-labelledby="compare-title"><h2 id="compare-title" className="section-title">Platform comparison</h2>
      <div className="three">
        <Bars title="Total views" note="The public count on every video, added up." rows={report.platforms.map(item => ({ platform: item.platform, value: item.totals?.views, text: count(item.totals?.views) }))} />
        <Bars title="Typical video" note="The middle video, so one hit does not distort it." rows={report.platforms.map(item => ({ platform: item.platform, value: item.typical, text: count(item.typical) }))} />
        <Bars title="Engagement rate" note="(Likes + comments) ÷ views, for all videos." rows={report.platforms.map(item => ({ platform: item.platform, value: item.totals?.engagement_rate, text: rate(item.totals?.engagement_rate) }))} />
      </div>
      <section className="report"><h3>Growth and rates, all time</h3><div className="table-scroll"><table className="report-table">
        <thead><tr><th scope="col">Measure</th>{report.platforms.map(item => <th key={item.platform} scope="col">{PLATFORMS[item.platform]}</th>)}</tr></thead>
        <tbody>
          {([['day', '24 hours'], ['week', '7 days'], ['month', '30 days']] as const).map(([key, name]) => cells(`Growth in ${name}`, 'Views gained ÷ views at the start',
            item => item.periods?.[key] ? <>{signedRate(item.periods[key]!.growth)}<small>{change(item.periods[key]!.views)} views</small></> : 'Not yet'))}
          {cells('Recent videos against earlier ones', 'Typical views, last 14 days and the 14 before',
            item => item.trend == null ? 'Too few videos' : <>{signedRate(item.trend)}<small>{count(item.earlier_typical)} to {count(item.recent_typical)}</small></>)}
          {cells('Like rate', 'Likes ÷ views', item => rate(item.totals?.like_rate))}
          {cells('Like-to-audience ratio', 'Likes ÷ followers', item => times(item.totals?.like_to_audience))}
          {cells('Shares', 'Counted by the platform', item => count(item.totals?.shares))}
          {cells('Saves', 'Counted by the platform', item => count(item.totals?.saves))}
        </tbody>
      </table></div><p>Each platform counts a view in its own way, so compare growth and rates before raw totals. A like-to-audience ratio above 1× means people who do not follow are liking the videos.</p></section>
      <section className="report"><h3>Typical views per video, by week published</h3>
        <LineChart label="Typical views per video by week" prefix="Week of " series={KEYS.filter(key => report.weeks[key]?.length).map(key => ({ platform: key, points: report.weeks[key]! }))} />
        <p>The newest week is still collecting views, so its point will rise.</p></section>
    </section>

    <section id="history" aria-labelledby="history-title">
      <div className="section-head"><h2 id="history-title" className="section-title">Views by day</h2>
        <nav className="ranges" aria-label="Date range">{RANGES.map(range => <a key={range} href={link({ days: String(range) }, 'history')} aria-current={range === days ? 'page' : undefined}>{range} days</a>)}</nav></div>
      <div className="three">{KEYS.map(key => {
        const list = recent(report.daily[key]);
        return <section key={key} className="report" data-platform={key}><h3>{PLATFORMS[key]}</h3>{list.length ? <>
          <p className="small">Best day: {count(Math.max(...list.map(([, views]) => views)))} views</p>
          <DayBars label={`${PLATFORMS[key]} views by day`} days={list.map(([date, views]) => ({ day: date, views: Math.max(0, views), text: `${day(date)}: ${count(views)} views` }))} />
          <div className="plot-labels"><span>{day(list[0][0])}</span><span>{day(list.at(-1)![0])}</span></div>
        </> : <p>{PLATFORMS[key]} gives no past daily figures. This chart starts once two days have been saved here.</p>}</section>;
      })}</div>
      <p className="under">Each chart has its own height, so compare shapes and not bar lengths. YouTube releases each day 2 to 3 days late. The chart below already includes the newest days.</p>
      <section className="report"><h3>Total views over time</h3>
        <LineChart label="Total views by day" series={KEYS.map(key => ({ platform: key, points: recent(report.totals[key]).map(([date, views]): [string, number] => [date, views]) })).filter(item => item.points.length > 0)} />
      </section>
    </section>

    <section id="advice" aria-labelledby="advice-title"><h2 id="advice-title" className="section-title">What to do next</h2>
      {analysis && <section className="report"><p className="headline">{analysis.headline}</p><p className="small">Deep analysis from {day(analysis.date)}. {analysis.basis}</p>
        <ol className="advice">{analysis.recommendations.map(item => <li key={item.priority}>
          <h3>{item.title}</h3><p>{item.action}</p><p className="small">How to judge it: {item.measure} Evidence: {item.evidence}.</p></li>)}</ol></section>}
      {report.recommendations.length > 0 && <section className="report"><h3>From today&rsquo;s numbers</h3>
        <ul className="advice plain">{report.recommendations.map(item => <li key={item.title}><strong>{item.title}</strong><p>{item.why} {item.action}</p>
          <p className="small">Evidence: {item.evidence} ({item.n} videos).</p></li>)}</ul></section>}
      {analysis && <section className="report"><h3>What the deep analysis found</h3>
        <ul className="patterns">{analysis.findings.map(item => <li key={item.title}><strong>{item.title}</strong><span>{item.text}</span></li>)}</ul>
        <details><summary>Limits of this analysis</summary><ul className="limits">{analysis.limits.map(item => <li key={item}>{item}</li>)}</ul></details></section>}
    </section>

    <section className="report" id="videos" aria-labelledby="videos-title">
      <div className="report-head"><h2 id="videos-title">Every video</h2><span className="small">{count(rows.length)} shown</span></div>
      <div className="filters">
        <nav className="ranges" aria-label="Platform">{[undefined, ...KEYS].map(key => <a key={key ?? 'all'} href={link({ platform: key }, 'videos')} aria-current={key === platform ? 'page' : undefined}>{key ? PLATFORMS[key] : 'All'}</a>)}</nav>
        <nav className="ranges" aria-label="Series">{SERIES.map(([key, name]) => <a key={name} href={link({ series: key }, 'videos')} aria-current={key === series ? 'page' : undefined}>{name}</a>)}</nav>
      </div>
      <div className="table-scroll"><table className="post-table">
        <thead><tr><th scope="col">Video</th>{(['views', 'newest', 'gain24', 'like_rate', 'engagement_rate', 'avg_seconds'] as const).map(key => <th key={key} scope="col" aria-sort={sort === key ? 'descending' : undefined}><a href={link({ sort: key === 'newest' ? undefined : key }, 'videos')}>{SORTS[key][0]}</a></th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.platform + row.id}>
          <th scope="row" data-platform={row.platform}><a href={`/admin/analytics/${row.platform}/${row.id}`}>{nameOf(row)}</a><small>{PLATFORMS[row.platform]}{episodeName(row) && `. ${row.title}`}</small></th>
          <td>{count(row.views)}</td><td>{day(new Date((row.published + 19_800) * 1000).toISOString().slice(0, 10))}</td><td>{change(row.gain24)}</td><td>{rate(row.like_rate)}</td><td>{rate(row.engagement_rate)}</td>
          <td>{row.avg_seconds == null ? '–' : `${row.avg_seconds.toFixed(1)}s`}{row.avg_percent != null && <small>{percent(row.avg_percent)}</small>}</td>
        </tr>)}</tbody>
      </table></div>
      {!rows.length && <p>No videos match these filters.</p>}
      <p>Facebook does not share watch time with the current login.</p>
    </section>
  </main></>;
}
