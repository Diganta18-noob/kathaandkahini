import { notFound } from 'next/navigation';
import { kept } from '@/lib/fresh-report';
import { env } from '@/lib/runtime';
import { readReport } from '@/lib/youtube-report';
import { requireChatGPTUser } from '../../chatgpt-auth';
import type { Report } from './format';

export type Loaded = { report: Report; missing?: undefined } | { report?: undefined; missing: string };

const newest = kept('youtube_report', readReport, () => env.DB);

/** Checks the studio sign-in before it touches the report. */
export async function loadReport(path: string): Promise<Loaded> {
  const user = await requireChatGPTUser(path);
  if (!env.ADMIN_EMAIL || user.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) notFound();
  try {
    const report = await newest();
    return report ? { report } : { missing: 'No analysis has arrived yet. The YouTube agent sends one every hour.' };
  } catch {
    return { missing: 'The analysis is temporarily unavailable. Reload to try again.' };
  }
}
