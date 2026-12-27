import { parseFeedback, saveFeedback } from '@/lib/feedback';

export async function POST(request: Request) {
  const feedback = parseFeedback(await request.json().catch(() => null));
  if (!feedback) return Response.json({ ok: false }, { status: 400 });
  const ok = await saveFeedback(feedback);
  return Response.json({ ok }, { status: ok ? 201 : 503 });
}
