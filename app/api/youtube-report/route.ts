import { publicKey } from '@/lib/oracle-key';
import { env } from '@/lib/runtime';
import { youtubeReportApi } from '@/lib/youtube-report';

export const dynamic = 'force-dynamic';
export const { POST } = youtubeReportApi(() => env.DB, publicKey);
