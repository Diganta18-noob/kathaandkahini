import { capital, evidenceOf, shares, percent, type Finding, type Shares, type Video } from './format';

export function Verdict({ video }: { video: Video }) {
  const { problem, evidence, change, confidence } = video.verdict;
  return <>
    <p className="verdict-problem">{problem}</p>
    <p>{evidenceOf(evidence)}</p>
    <p className="verdict-try"><strong>Try:</strong> {change}</p>
    {confidence !== 'none' && <p className="small">Confidence: {confidence}. Where viewers leave is measured. The reason is a likely explanation.</p>}
  </>;
}

export function Pattern({ finding }: { finding: Finding }) {
  return <li><strong>{finding.topic}</strong><span>{finding.text ??
    `${capital(finding.best!)} leads with ${finding.best_value} ${finding.unit} (${finding.best_n} videos). ${capital(finding.other!)} has ${finding.other_value} (${finding.other_n} videos).`}</span></li>;
}

export function ShareBars({ title, rows, kind }: { title: string; rows: Shares; kind: string }) {
  const list = shares(rows, kind);
  return <section className="report"><h2>{title}</h2>
    {list.length ? <ul className="bars">{list.map(({ name, share }) => <li key={name}>
      <span>{name}</span><span>{percent(share)}</span><i style={{ inlineSize: `${Math.max(1, share * 100)}%` }} />
    </li>)}</ul> : <p>YouTube has not shared enough data.</p>}
  </section>;
}

export function DayBars({ days, label }: { days: { day: string; views: number; text: string }[]; label: string }) {
  const top = Math.max(1, ...days.map(item => item.views));
  return <div className="plot day-plot" role="img" aria-label={`${label}. ${days.map(item => item.text).join('; ')}`}>
    {days.map(item => <span key={item.day} data-tip={item.text}><i style={{ height: item.views ? `${item.views / top * 100}%` : '2px' }} /></span>)}
  </div>;
}
