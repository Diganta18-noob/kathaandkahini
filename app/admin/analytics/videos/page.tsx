import { Go } from '../../go';
import { change, count, day, percent } from '../../youtube/format';
import { KEYS, PLATFORMS, SORTS, episodeName, nameOf, pick, rate, type SortKey } from '../format';
import { publishedDay } from '../insights';
import { loadPlatforms } from '../load';
import { pictures } from '../parts';
import { Thumb } from '../thumb';
import { Head, Panel, Shell } from '../shell';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Every video | Katha & Kahini', robots: { index: false, follow: false } };

const SERIES = [[undefined, 'All series'], ['mahabharata', 'Mahabharata'], ['ramayana', 'Ramayana'], ['other', 'Other']] as const;
type Query = { platform?: string; series?: string; sort?: string };

export default async function Videos({ searchParams }: { searchParams: Promise<Query> }) {
  const { report, missing } = await loadPlatforms('/admin/analytics/videos');
  const query = await searchParams;
  if (!report) return <Shell page="/videos"><h1>Every video</h1><p className="alert" role="status">{missing}</p></Shell>;
  const platform = KEYS.find(key => key === query.platform), series = SERIES.find(([key]) => key === query.series)?.[0];
  const sort: SortKey = query.sort && query.sort in SORTS ? query.sort as SortKey : 'newest';
  const link = (next: Query) => {
    const all = Object.entries({ platform, series, sort: sort === 'newest' ? undefined : sort, ...next }).filter(([, value]) => value);
    return `/admin/analytics/videos${all.length ? '?' + new URLSearchParams(all as [string, string][]) : ''}`;
  };
  const picture = pictures(report.videos), rows = pick(report.videos, { platform, series, sort }), most = Math.max(...rows.map(row => row.views ?? 0), 1);
  return <Shell page="/videos">
    <Head title="Every video" report={report}>Each upload on each platform. Open one to see its history and all its figures.</Head>
    <Panel title={`${count(rows.length)} ${rows.length === 1 ? 'video' : 'videos'}`} note="Choose a column to sort by it" side={<div className="filters">
      <nav className="segments" aria-label="Platform">{[undefined, ...KEYS].map(key => <Go key={key ?? 'all'} href={link({ platform: key })} aria-current={key === platform ? 'page' : undefined}>{key ? PLATFORMS[key] : 'All'}</Go>)}</nav>
      <nav className="segments" aria-label="Series">{SERIES.map(([key, name]) => <Go key={name} href={link({ series: key })} aria-current={key === series ? 'page' : undefined}>{name}</Go>)}</nav></div>}>
      <div className="scroll tall" tabIndex={0} role="region" aria-label="Every video"><table className="posts">
        <thead><tr><th scope="col">Video</th>{(['views', 'newest', 'gain24', 'like_rate', 'engagement_rate', 'avg_seconds'] as const).map(key => <th key={key} scope="col" aria-sort={sort === key ? 'descending' : undefined}><Go href={link({ sort: key === 'newest' ? undefined : key })}>{SORTS[key][0]}</Go></th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.platform + row.id} data-platform={row.platform}>
          <th scope="row"><Thumb src={picture(row)} /><Go href={`/admin/analytics/${row.platform}/${row.id}`}><span className="key">{nameOf(row)}</span><small>{PLATFORMS[row.platform]}{episodeName(row) && ` · ${row.title}`}</small></Go></th>
          <td className="meter">{count(row.views)}<i style={{ inlineSize: `${Math.sqrt((row.views ?? 0) / most) * 100}%` }} /></td><td>{day(publishedDay(row.published))}</td><td>{change(row.gain24)}</td><td>{rate(row.like_rate)}</td><td>{rate(row.engagement_rate)}</td>
          <td>{row.avg_seconds == null ? '–' : `${row.avg_seconds.toFixed(1)}s`}{row.avg_percent != null && <small>{percent(row.avg_percent)}</small>}</td>
        </tr>)}</tbody></table></div>
      {!rows.length && <p className="blank">No videos match these filters.</p>}
      <p className="foot">The smaller figure under watch time is the average part of the video watched. Instagram does not give the length needed for it.</p>
    </Panel>
  </Shell>;
}
