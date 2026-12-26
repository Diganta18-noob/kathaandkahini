import { LineChart, Scatter, StackedBars } from '../charts';
import { change, count, moment } from '../../youtube/format';
import { KEYS, PLATFORMS, nameOf, rate, signedRate, times } from '../format';
import { spread } from '../insights';
import { loadPlatforms } from '../load';
import { Measures, SeriesPanel, WeekdayPanel, growthOf } from '../parts';
import { Head, Legend, Panel, Shell } from '../shell';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Compare platforms | Katha & Kahini', robots: { index: false, follow: false } };

export default async function Compare() {
  const { report, missing } = await loadPlatforms('/admin/analytics/compare');
  if (!report) return <Shell page="/compare"><h1>Compare platforms</h1><p className="alert" role="status">{missing}</p></Shell>;
  const { videos, platforms } = report, hours = Math.round((report.at - report.from) / 3600);
  const dots = videos.flatMap(row => row.views != null && row.views >= 50 && row.engagement_rate != null ? [{ id: row.id, platform: row.platform, name: nameOf(row), views: row.views, engagement: row.engagement_rate }] : []);
  return <Shell page="/compare">
    <Head title="Compare platforms" report={report}>YouTube, Instagram and Facebook side by side. Each counts a view in its own way, so trust growth and rates more than raw totals.</Head>
    <div className="grid">
      <Panel title="Typical views by week" note="Middle video of each publishing week. The newest week is still rising" className="span-6">
        <LineChart label="Typical views per video by week" prefix="Week of " series={KEYS.filter(key => report.weeks[key]?.length).map(key => ({ platform: key, points: report.weeks[key]! }))} /></Panel>
      <Panel title="How far videos travel" note="Number of videos in each range of views" className="span-6" side={<Legend />}><StackedBars columns={spread(videos)} label="Number of videos by views" unit="videos" /></Panel>
      <Panel title={`Last ${hours} hours`} note={`${moment(report.from * 1000)} to ${moment(report.at * 1000)}`} className="span-6"><Measures platforms={platforms} lines={[
      ['Episodes uploaded', 'Published in this period', item => count(item.uploads?.length)],
      ['Views gained', 'Views now − views at the start', item => change(item.window?.views)],
      ['Growth', 'Views gained ÷ views at the start', item => signedRate(item.window?.growth)],
      ['Like rate', 'Likes gained ÷ views gained', item => rate(item.window?.like_rate)],
      ['Engagement rate', '(Likes + comments gained) ÷ views gained', item => rate(item.window?.engagement_rate)],
      ['Like-to-audience', 'Likes gained ÷ followers', item => times(item.window?.like_to_audience)],
      ['New followers', 'Followers now − at the start', item => change(item.window?.followers)],
    ]} />
        <p className="foot">A dash means there is no figure, or no earlier reading to compare with. It never means zero.</p>
        {report.reports.length > 1 && <details><summary>Earlier reports</summary><div className="scroll"><table className="measures">
          <thead><tr><th scope="col">Report</th>{KEYS.map(key => <th key={key} scope="col">{PLATFORMS[key]}</th>)}</tr></thead>
          <tbody>{report.reports.slice(1).map(old => <tr key={old.at}><th scope="row">{moment(old.at * 1000)}</th>{KEYS.map(key => {
            const item = old.platforms.find(part => part.platform === key);
            return <td key={key}>{change(item?.window?.views)}<small>{item?.uploads == null ? 'uploads –' : `${item.uploads} uploaded`}</small></td>;
          })}</tr>)}</tbody></table></div></details>}
      </Panel>
      <Panel title="All time" note="Growth, reach and response" className="span-6"><Measures platforms={platforms} lines={[
      ['Growth in 24 hours', 'Views gained ÷ views at the start', growthOf('day')],
      ['Growth in 7 days', 'Views gained ÷ views at the start', growthOf('week')],
      ['Growth in 30 days', 'Views gained ÷ views at the start', growthOf('month')],
      ['Typical video', 'Middle video, so one hit does not distort it', item => count(item.typical)],
      ['Recent against earlier', 'Typical views, last 14 days and 14 before', item => item.trend == null ? <span className="none">Too few</span> : <>{signedRate(item.trend)}<small>{count(item.earlier_typical)} to {count(item.recent_typical)}</small></>],
      ['Like rate', 'Likes ÷ views', item => rate(item.totals?.like_rate)],
      ['Engagement rate', '(Likes + comments) ÷ views', item => rate(item.totals?.engagement_rate)],
      ['Like-to-audience', 'Likes ÷ followers', item => times(item.totals?.like_to_audience)],
      ['Shares and saves', 'Counted by the platform', item => `${count(item.totals?.shares)} / ${count(item.totals?.saves)}`],
    ]} /></Panel>
      <Panel title="Views against engagement" note="Each dot is a video with 50 or more views. Open one for its details" className="span-6 wide" side={<Legend />}>
        {dots.length ? <Scatter points={dots} /> : <p className="blank">No video has 50 views yet.</p>}</Panel>
      <SeriesPanel videos={videos} className="span-3 half" /><WeekdayPanel videos={videos} className="span-3 half" />
    </div>
  </Shell>;
}
