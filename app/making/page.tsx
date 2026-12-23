import type { Metadata } from 'next';
import { SiteFooter } from '../components/site-footer';
import { LiveWorkflow } from './live-workflow';
import './making.css';

export const metadata: Metadata = {
  title: 'How an episode is made | Katha & Kahini',
  description: 'Follow the next Mahabharata or Ramayana episode, step by step, as it is made.',
};

export default function Making() {
  return <div className="home making">
    <header className="site-header"><div className="wrap">
      <a className="wordmark" href="/"><img src="/assets/logo.svg" width="36" height="36" alt="" />Katha &amp; Kahini</a>
      <nav aria-label="Main"><a href="/#episodes">Episodes</a></nav>
    </div></header>
    <main className="wrap">
      <h1>How an episode is made</h1>
      <p className="making-lead">Each film passes through these six steps. The lamp shows where the current one is.</p>
      <LiveWorkflow />
    </main>
    <SiteFooter />
  </div>;
}
