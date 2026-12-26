import { env } from '@/lib/runtime';
import { notFound } from 'next/navigation';
import { requireChatGPTUser } from '../../chatgpt-auth';
import { StudioHeader } from '../studio-header';
import PublishingDesk from './publishing-desk';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Publishing desk | Katha & Kahini',
  robots: { index: false, follow: false },
};

export default async function PublishingPage() {
  const user = await requireChatGPTUser('/admin/publishing');
  if (!env.ADMIN_EMAIL || user.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) notFound();

  return <>
    <StudioHeader><a href="/admin/analytics">All platforms</a><a href="/admin">Audience analytics</a><a href="/admin/youtube">YouTube analysis</a><a href="/">Watch site</a></StudioHeader>
    <PublishingDesk />
  </>;
}
