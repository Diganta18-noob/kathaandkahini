import { env } from '@/lib/runtime';
import { workflowApi } from '@/lib/workflow-api';

/** The public half of the signing key on Oracle. It can check updates but not create them. */
const publicKey = 'MCowBQYDK2VwAyEAR5haTyeSLHCI/fve9XXK8upcFr/k0K0xzG6QZfnGVME=';

export const dynamic = 'force-dynamic';
export const { GET, POST } = workflowApi(() => env.DB, publicKey);
