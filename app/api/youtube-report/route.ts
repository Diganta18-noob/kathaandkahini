import { renewing, youtubeReport } from '@/lib/fresh-report';
import { publicKey } from '@/lib/oracle-key';
import { env } from '@/lib/runtime';
import { youtubeReportApi } from '@/lib/youtube-report';

export const dynamic = 'force-dynamic';
export const POST = renewing(youtubeReport, youtubeReportApi(() => env.DB, publicKey).POST);
