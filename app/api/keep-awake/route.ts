import { keepAwake } from '@/lib/feedback';

/** vercel.json 의 cron 이 하루 한 번 부른다. 짧게 읽기만 하고 내용은 돌려주지 않아 열어둔다. */
export const dynamic = 'force-dynamic';

export async function GET() {
  const ok = await keepAwake();
  return Response.json({ ok }, { status: ok ? 200 : 503 });
}
