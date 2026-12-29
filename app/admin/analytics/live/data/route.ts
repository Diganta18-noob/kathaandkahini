import { getChatGPTUser } from '@/app/chatgpt-auth';
import { liveViews } from '@/lib/fresh-report';
import { env } from '@/lib/runtime';

export const dynamic = 'force-dynamic';
const HEADERS = { 'Cache-Control': 'private, no-store' };

/** The Live page asks here every 10 seconds. Only the signed-in owner gets an answer. */
export async function GET() {
  const user = await getChatGPTUser();
  if (!user || !env.ADMIN_EMAIL || user.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) return new Response(null, { status: 401, headers: HEADERS });
  try {
    return Response.json({ data: await liveViews.get(), now: Math.floor(Date.now() / 1000) }, { headers: HEADERS });
  } catch {
    return new Response(null, { status: 503, headers: HEADERS });
  }
}
