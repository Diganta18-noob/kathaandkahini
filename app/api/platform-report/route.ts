import { renewing } from '@/lib/fresh-report';
import { publicKey } from '@/lib/oracle-key';
import { platformReportApi } from '@/lib/platform-report';
import { env } from '@/lib/runtime';

export const dynamic = 'force-dynamic';
export const POST = renewing('platform_report', platformReportApi(() => env.DB, publicKey).POST);
