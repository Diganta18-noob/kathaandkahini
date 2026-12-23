import { env } from '@/lib/runtime';
import { publicKey } from '@/lib/oracle-key';
import { workflowApi } from '@/lib/workflow-api';

export const dynamic = 'force-dynamic';
export const { GET, POST } = workflowApi(() => env.DB, publicKey);
