import { publicKey } from '@/lib/oracle-key';
import { liveViewsApi } from '@/lib/live-views';
import { env } from '@/lib/runtime';

export const dynamic = 'force-dynamic';
export const { POST } = liveViewsApi(() => env.DB, publicKey);
