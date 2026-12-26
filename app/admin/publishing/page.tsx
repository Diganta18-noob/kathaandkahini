import { env } from '@/lib/runtime';
import { notFound } from 'next/navigation';
import { requireChatGPTUser } from '../../chatgpt-auth';
import { Shell } from '../analytics/shell';
import PublishingDesk from './publishing-desk';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Publishing desk | Katha & Kahini',
  robots: { index: false, follow: false },
};

export default async function PublishingPage() {
  const user = await requireChatGPTUser('/admin/publishing');
  if (!env.ADMIN_EMAIL || user.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) notFound();

  return <Shell page="/admin/publishing"><PublishingDesk /></Shell>;
}
