'use client';

import type { CSSProperties } from 'react';
import { Go } from '../../go';
import { change } from '../../youtube/format';
import { PLATFORMS, episodeName, nameOf } from '../format';
import { Panel } from '../shell';
import { Thumb } from '../thumb';
import { busiest, spacing, together, type LiveViews, type Rising } from './live';

const LANES = [100 / 6, 50, 500 / 6];
type Wire = { key: string; lane: number; platform: string; gap: number | null; stopped?: boolean };

/** Lines that join three cards to the middle. The dots are a dotted line that moves, so they stay round at any size. */
function Wires({ wires, out = false, upright = false }: { wires: Wire[]; out?: boolean; upright?: boolean }) {
  const at = (along: number, across: number) => upright ? `${across} ${along}` : `${along} ${across}`;
  return <svg className={`map-wires ${upright ? 'map-upright' : 'map-level'}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{wires.map(wire => {
    const [from, to] = out ? [50, LANES[wire.lane]] : [LANES[wire.lane], 50];
    const path = `M${at(0, from)} C${at(50, from)} ${at(50, to)} ${at(100, to)}`;
    return <g key={wire.key} data-platform={wire.platform} data-stopped={wire.stopped || undefined}><path className="map-line" d={path} />
      {wire.gap !== null && !wire.stopped && <path className="map-dots" d={path} style={{ '--gap': `${wire.gap}px`, strokeDasharray: `0 ${wire.gap}`, animationDuration: `${wire.gap / 36}s` } as CSSProperties} />}</g>;
  })}</svg>;
}

/** New views on their way from each platform to the episodes that gain most. Every dot stands on a real reading. */
export function LiveMap({ data, stopped, picture }: { data: LiveViews; stopped: boolean; picture: (row: Rising) => string[] }) {
  const five = together(data.platforms, 'five'), most = busiest(data), top = data.rising.slice(0, 3);
  const incoming = data.platforms.map((item, lane): Wire => ({ key: item.platform, lane, platform: item.platform, gap: spacing(item.five, most), stopped: stopped || !item.ok }));
  // Kept in a fixed order, so a card can slide to its new place when it overtakes another.
  const places = top.map((row, lane) => ({ row, lane, key: row.platform + row.id })).sort((a, b) => a.key < b.key ? -1 : 1);
  const outgoing = places.map(({ row, lane, key }): Wire => ({ key, lane, platform: row.platform, gap: spacing(row.hour, top[0].hour), stopped }));

  return <Panel title="Live map" note="Closer dots mean more new views" className="map-box">
    <div className="live-map">
      <ul className="map-side">{data.platforms.map((item, lane) => <li key={item.platform} data-platform={item.platform} style={{ '--lane': lane } as CSSProperties}>
        <Go href={`/admin/analytics/${item.platform}`}><i key={item.views} className="map-glow" /><span className="key">{PLATFORMS[item.platform]}</span>
          <b>{stopped || !item.ok ? 'Delayed' : item.five === null ? 'Measuring' : change(item.five)}</b><small>last 5 minutes</small></Go></li>)}</ul>
      <Wires wires={incoming} /><Wires wires={incoming} upright />
      <div className="map-hub" data-stopped={stopped || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo.svg" alt="" width="40" height="40" /><b key={five.value} className="tick">{change(five.value)}</b><small>new views</small></div>
      <Wires wires={outgoing} out /><Wires wires={outgoing} out upright />
      {top.length ? <ul className="map-side map-films">{places.map(({ row, lane, key }) => <li key={key} data-platform={row.platform} style={{ '--lane': lane } as CSSProperties}>
        <a href={row.url} target="_blank" rel="noreferrer"><Thumb src={picture(row)} /><span className="map-name">{nameOf(row)}</span>
          <b>{change(row.hour)}</b><small>{episodeName(row) ? `${PLATFORMS[row.platform]}, last hour` : 'last hour'}</small></a></li>)}</ul>
        : <p className="blank">No new views in the last hour.</p>}
    </div></Panel>;
}
