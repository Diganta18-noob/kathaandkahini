import { liveViews } from '@/lib/fresh-report';
import { episodeName } from '../format';
import { loadPlatforms } from '../load';
import { Shell } from '../shell';
import { LiveCounter } from './counter';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Live views | Katha & Kahini', robots: { index: false, follow: false } };

export default async function Live() {
  const { report } = await loadPlatforms('/admin/analytics/live'); // Checks the sign-in first.
  const first = await liveViews.get().catch(() => null);
  const shorts = Object.fromEntries((report?.videos ?? []).filter(row => row.platform === 'youtube' && episodeName(row)).map(row => [episodeName(row)!, row.id]));
  const covers = Object.fromEntries((report?.videos ?? []).filter(row => row.cover).map(row => [row.platform + row.id, row.cover!]));
  return <Shell page="/live"><LiveCounter first={first} started={Math.floor(Date.now() / 1000)} shorts={shorts} covers={covers} /></Shell>;
}
