import { Go } from '../go';
import type { ReactNode } from 'react';
import { ChartColumn, Clapperboard, Clock, ExternalLink, LayoutDashboard, Lightbulb, LogOut, Radio, Scale, Send, TvMinimalPlay } from 'lucide-react';
import { ageOf, moment } from '../youtube/format';
import { KEYS, PLATFORMS, type PlatformReport } from './format';

const HOME = '/admin/analytics', LATE = 14 * 3_600_000; // A report comes every 12 hours.
const PAGES = [['', 'Overview', LayoutDashboard], ['/live', 'Live views', Radio], ['/audience', 'Audience timing', Clock], ['/compare', 'Compare', Scale], ['/advice', 'What to do', Lightbulb], ['/videos', 'Every video', Clapperboard]] as const;
const STUDIO = [['/admin/youtube', 'YouTube deep dive', TvMinimalPlay], ['/admin', 'Website plays', ChartColumn], ['/admin/publishing', 'Publishing desk', Send], ['/', 'Watch site', ExternalLink]] as const;

export function Shell({ page, children }: { page?: string; children: ReactNode }) {
  const current = (path: string) => page === path ? 'page' as const : undefined;
  return <div className="dash">
    <aside className="dash-side">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <Go className="dash-brand" href={HOME}><img src="/assets/logo.svg" alt="" width="32" height="32" />Katha &amp; Kahini</Go>
      <nav aria-label="Analytics">{PAGES.map(([path, name, Icon]) => <Go key={path} href={HOME + path} ready aria-current={current(path)}><Icon />{name}</Go>)}</nav>
      <nav aria-label="Platforms"><p>Platforms</p>{KEYS.map(key => <Go key={key} href={`${HOME}/${key}`} ready data-platform={key} aria-current={current(`/${key}`)}><i />{PLATFORMS[key]}</Go>)}</nav>
      <nav aria-label="Studio"><p>Studio</p>{STUDIO.map(([href, name, Icon]) => <Go key={href} href={href} ready aria-current={current(href)}><Icon />{name}</Go>)}</nav>
      <form className="dash-out" action="/admin/sign-out" method="post"><button type="submit"><LogOut />Log out</button></form>
    </aside>
    <main className="dash-main">{children}</main>
  </div>;
}

/** Title, one plain sentence, freshness, and a warning when something stopped. */
export function Head({ title, report, children }: { title: string; report: PlatformReport; children?: ReactNode }) {
  const now = Date.now(), at = report.at * 1000;
  return <><div className="dash-head"><div><h1>{title}</h1>{children && <p className="verdict">{children}</p>}</div>
    <p className="fresh">Updated {moment(at)} IST<small>New reports at 8 AM and 8 PM</small></p></div>
    {now - at > LATE && <p className="alert" role="status">This report is from {ageOf(at, now)}. The 12-hour job may have stopped.</p>}
    {report.platforms.filter(item => !item.ok).map(item => <p key={item.platform} className="alert" role="status">
      {PLATFORMS[item.platform]} could not be read in the last run ({item.note}). {item.read_at ? `Its figures are from ${moment(item.read_at * 1000)} IST.` : 'It has no figures yet.'}</p>)}</>;
}

export function Panel({ title, note, side, className = '', children }: { title: string; note?: ReactNode; side?: ReactNode; className?: string; children: ReactNode }) {
  return <section className={`panel-box ${className}`}><header><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{side}</header>{children}</section>;
}
export const Legend = () => <ul className="legend">{KEYS.map(key => <li key={key} data-platform={key}>{PLATFORMS[key]}</li>)}</ul>;
