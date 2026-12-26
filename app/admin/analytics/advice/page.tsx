import { day } from '../../youtube/format';
import { loadPlatforms } from '../load';
import { Evidence } from '../parts';
import { Head, Panel, Shell } from '../shell';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'What to do | Katha & Kahini', robots: { index: false, follow: false } };

export default async function Advice() {
  const { report, missing } = await loadPlatforms('/admin/analytics/advice');
  if (!report) return <Shell page="/advice"><h1>What to do</h1><p className="alert" role="status">{missing}</p></Shell>;
  const analysis = report.analysis;
  return <Shell page="/advice">
    <Head title="What to do" report={report}>{analysis?.headline}</Head>
    <div className="grid">
      {analysis && <Panel title="What to do next" className="span-8">
        <ol className="advice">{analysis.recommendations.map(item => <li key={item.priority}><h3>{item.title}</h3><p>{item.action}</p><p className="judge">Judge it by: {item.measure}</p><Evidence level={item.evidence} /></li>)}</ol>
        <p className="foot">Deep analysis from {day(analysis.date)}. {analysis.basis}</p></Panel>}
      {report.recommendations.length > 0 && <Panel title="Seen in today&rsquo;s numbers" className={analysis ? 'span-4' : 'span-12'}>
        <ul className="signals">{report.recommendations.map(item => <li key={item.title}><h3>{item.title}</h3><p>{item.why} {item.action}</p><Evidence level={item.evidence} note={`${item.n} videos`} /></li>)}</ul></Panel>}
      {analysis && <Panel title="Full deep analysis" className="span-12">
        <dl className="findings">{analysis.findings.map(item => <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>)}</dl>
        <h3>Limits</h3><ul className="limits">{analysis.limits.map(item => <li key={item}>{item}</li>)}</ul></Panel>}
    </div>
  </Shell>;
}
