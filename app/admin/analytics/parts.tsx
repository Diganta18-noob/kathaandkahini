import type { CSSProperties, ReactNode } from 'react';
import { capital, change, count } from '../youtube/format';
import { KEYS, PLATFORMS, episodeName, nameOf, signedRate, type Platform, type PlatformKey, type PostRow } from './format';
import { bySeries, byWeekday } from './insights';
import { Panel } from './shell';

const ENOUGH = 5; // A weekday with fewer videos is shown but never shaded as good or bad.
const STRENGTH: Record<string, number> = { weak: 1, medium: 2, strong: 3 };
type Parts = { platform: PlatformKey; value: number | null }[];

export type Pictures = (row: Pick<PostRow, 'platform' | 'id' | 'series' | 'episode'>) => string | null;
/** Instagram and Facebook pictures expire, so an episode borrows the picture of its YouTube Short. */
export function pictures(videos: PostRow[]): Pictures {
  const ids = new Map(videos.filter(row => row.platform === 'youtube' && episodeName(row)).map(row => [episodeName(row)!, row.id]));
  return row => {
    const id = row.platform === 'youtube' ? row.id : ids.get(episodeName(row) ?? '');
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
  };
}
export function Thumb({ src, large }: { src: string | null; large?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className={`thumb${large ? ' thumb-large' : ''}`}>{src && <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" />}</span>;
}

/** One thin bar split by platform. Only for figures that can be added together. */
function Split({ parts }: { parts: Parts }) {
  return <span className="split" aria-hidden="true">{parts.map(part => part.value ? <i key={part.platform} data-platform={part.platform} style={{ flexGrow: part.value }} /> : null)}</span>;
}
export function Tally({ name, value, note, parts }: { name: string; value: string; note: string; parts?: Parts }) {
  return <div className="tally"><h2>{name}</h2><strong>{value}</strong>{parts && <Split parts={parts} />}<p>{note}</p></div>;
}
export function Donut({ parts, total }: { parts: Parts; total: number }) {
  const shares = parts.map(part => (part.value ?? 0) / total * 100);
  return <div className="donut"><div><svg viewBox="0 0 120 120" aria-hidden="true">{parts.map((part, i) => <circle key={part.platform} data-platform={part.platform} cx="60" cy="60" r="49" pathLength="100"
    strokeDasharray={`${Math.max(0.5, shares[i] - 0.8)} 100`} strokeDashoffset={-shares.slice(0, i).reduce((all, share) => all + share, 0)} />)}</svg>
    <p><strong>{count(total)}</strong>views</p></div>
    <table><tbody>{parts.map((part, i) => <tr key={part.platform}><th scope="row" data-platform={part.platform}><span className="key">{PLATFORMS[part.platform]}</span></th><td>{count(part.value)}</td><td>{shares[i].toFixed(1)}%</td></tr>)}</tbody></table></div>;
}
export function Ranked({ rows, field, picture }: { rows: PostRow[]; field: 'views' | 'gain24'; picture: Pictures }) {
  const most = rows[0]?.[field] ?? 1;
  return <ol className="ranked">{rows.map(row => <li key={row.platform + row.id} data-platform={row.platform}><Thumb src={picture(row)} />
    <a href={`/admin/analytics/${row.platform}/${row.id}`}><span className="key">{nameOf(row)}</span><small>{episodeName(row) ? row.title : PLATFORMS[row.platform]}</small></a>
    <b>{field === 'views' ? count(row.views) : change(row.gain24)}</b><i style={{ inlineSize: `${Math.max(0.5, row[field]! / most * 100)}%` }} /></li>)}</ol>;
}
export const Evidence = ({ level, note }: { level: string; note?: string }) => <span className="evidence" data-level={STRENGTH[level] ?? 1}><i /><i /><i />{capital(level)} evidence{note && `, ${note}`}</span>;

export function Measures({ platforms, lines }: { platforms: Platform[]; lines: [name: string, how: string, value: (item: Platform) => ReactNode][] }) {
  return <div className="scroll"><table className="measures">
    <thead><tr><th scope="col">Measure</th>{platforms.map(item => <th key={item.platform} scope="col" data-platform={item.platform}><span className="key">{PLATFORMS[item.platform]}</span></th>)}</tr></thead>
    <tbody>{lines.map(([name, how, value]) => <tr key={name}><th scope="row">{name}<small>{how}</small></th>{platforms.map(item => <td key={item.platform}>{value(item)}</td>)}</tr>)}</tbody></table></div>;
}
export const growthOf = (key: 'day' | 'week' | 'month') => function Growth(item: Platform) {
  const period = item.periods?.[key];
  return period ? <>{signedRate(period.growth)}<small>{change(period.views)}</small></> : <span className="none">Not yet</span>;
};

export function SeriesPanel({ videos, only, className }: { videos: PostRow[]; only?: PlatformKey; className: string }) {
  const split = bySeries(videos).filter(item => !only || item.platform === only), most = Math.max(...split.flatMap(item => [item.mahabharata.typical ?? 0, item.ramayana.typical ?? 0]), 1);
  return <Panel title="Mahabharata or Ramayana" note="Typical views per video" className={className}>
    <ul className="pairs">{split.map(item => <li key={item.platform}>{!only && <h3>{PLATFORMS[item.platform]}</h3>}{(['mahabharata', 'ramayana'] as const).map(name =>
      <div key={name} data-series={name}><span>{capital(name)} <small>{item[name].n} videos</small></span><b>{count(item[name].typical)}</b><i style={{ inlineSize: `${Math.max(0.5, (item[name].typical ?? 0) / most * 100)}%` }} /></div>)}</li>)}</ul></Panel>;
}
export function WeekdayPanel({ videos, only, className }: { videos: PostRow[]; only?: PlatformKey; className: string }) {
  const keys = only ? [only] : KEYS, week = byWeekday(videos).map(item => ({ name: item.name, cells: item.cells.filter(cell => keys.includes(cell.platform)) }));
  const heat = Object.fromEntries(keys.map((key, i) => [key, Math.max(...week.map(item => item.cells[i].n < ENOUGH ? 0 : item.cells[i].typical ?? 0), 1)]));
  return <Panel title="Best day to publish" note="Typical views by weekday" className={className}>
    <table className="heat"><thead><tr><th scope="col"><span className="sr-only">Day</span></th>{only ? <><th scope="col">Typical views</th><th scope="col">Videos</th></> : keys.map(key => <th key={key} scope="col">{PLATFORMS[key]}</th>)}</tr></thead>
      <tbody>{week.map(item => <tr key={item.name}><th scope="row">{item.name}</th>{item.cells.map(cell => <td key={cell.platform} title={`${cell.n} ${cell.n === 1 ? 'video' : 'videos'}`} className={cell.n < ENOUGH ? 'few' : undefined}
        style={{ '--heat': cell.typical == null ? 0 : cell.typical / heat[cell.platform] } as CSSProperties}>{count(cell.typical)}</td>)}{only && <td className="few">{item.cells[0].n}</td>}</tr>)}</tbody></table>
    <p className="foot">{only ? 'Shaded by typical views.' : 'Shaded within each platform.'} Grey boxes have fewer than {ENOUGH} videos. Treat all of it as a hint.</p></Panel>;
}
