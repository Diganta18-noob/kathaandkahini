import { publicKey } from '@/lib/oracle-key';
import { platformReportApi } from '@/lib/platform-report';
import { env } from '@/lib/runtime';

export const dynamic = 'force-dynamic';
export const { POST } = platformReportApi(() => env.DB, publicKey);
