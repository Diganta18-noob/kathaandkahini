import { notFound } from 'next/navigation';
import { kept } from '@/lib/fresh-report';
import { readPlatformReport } from '@/lib/platform-report';
import { env } from '@/lib/runtime';
import { requireChatGPTUser } from '../../chatgpt-auth';
import type { PlatformReport } from './format';

export type Loaded = { report: PlatformReport; missing?: undefined } | { report?: undefined; missing: string };

const newest = kept('platform_report', readPlatformReport, () => env.DB);

/** Checks the studio sign-in before it touches the report. */
export async function loadPlatforms(path: string): Promise<Loaded> {
  const user = await requireChatGPTUser(path);
  if (!env.ADMIN_EMAIL || user.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) notFound();
  try {
    const report = await newest();
    return report ? { report } : { missing: 'No report has arrived yet. A new one comes every 12 hours.' };
  } catch {
    return { missing: 'The dashboard is temporarily unavailable. Reload to try again.' };
  }
}
