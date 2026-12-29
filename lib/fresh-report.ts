import { getCache } from '@vercel/functions';
import { after } from 'next/server';
import { keeper } from './kept.ts';
import { readLiveViews } from './live-views.ts';
import { readPlatformReport } from './platform-report.ts';
import { env } from './runtime.ts';
import { readWorkflow } from './workflow-api.ts';
import { readReport } from './youtube-report.ts';

/** Vercel's store in the same region as the pages. Private pages check the sign-in before they read from it. */
export const keep = keeper(() => getCache({ namespace: 'kahini' }), task => after(task));

export const youtubeReport = keep('youtube_report', () => readReport(env.DB!));
export const platformReport = keep('platform_report', () => readPlatformReport(env.DB!));
export const liveViews = keep('live_views', () => readLiveViews(env.DB!));
export const workflow = keep('workflow_status', () => readWorkflow(env.DB!));

/** Puts Oracle's new report in place right after it is stored, so the next visitor does not wait for the database. */
export const renewing = (copy: { renew(): Promise<void> }, post: (request: Request) => Promise<Response>) => async (request: Request) => {
  const response = await post(request);
  if (response.status === 204) after(copy.renew);
  return response;
};
