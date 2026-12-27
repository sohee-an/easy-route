import { parseFeedback, saveFeedback } from '@/lib/feedback';

export async function POST(request: Request) {
  // 다른 사이트에서 대신 누르게 하는 것을 막는다
  const from = request.headers.get('sec-fetch-site');
  if (from && from !== 'same-origin') return Response.json({ ok: false }, { status: 403 });

  const feedback = parseFeedback(await request.json().catch(() => null));
  if (!feedback) return Response.json({ ok: false }, { status: 400 });
  const ok = await saveFeedback(feedback);
  return Response.json({ ok }, { status: ok ? 201 : 503 });
}
