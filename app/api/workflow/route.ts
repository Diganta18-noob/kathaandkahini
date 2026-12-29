import { renewing, workflow } from '@/lib/fresh-report';
import { env } from '@/lib/runtime';
import { publicKey } from '@/lib/oracle-key';
import { workflowApi } from '@/lib/workflow-api';

export const dynamic = 'force-dynamic';
const api = workflowApi(() => env.DB, publicKey, Date.now, workflow.get);
export const GET = api.GET;
export const POST = renewing(workflow, api.POST);
