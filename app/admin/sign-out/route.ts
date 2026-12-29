import { endAdminSession } from '@/lib/admin-session';

export const dynamic = 'force-dynamic';

/** A normal form post, so the browser loads a new page and forgets the studio pages it had prepared. */
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return new Response(null, { status: 403 });
  await endAdminSession();
  return new Response(null, { status: 303, headers: { Location: '/admin/sign-in', 'Cache-Control': 'no-store' } });
}
