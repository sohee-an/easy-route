import { findRoad } from './roads';

export type Verdict = 'match' | 'differ';
export type Feedback = { road: string; verdict: Verdict };

/** 목록에 있는 길만 받는다. 사용자가 직접 넣은 출발지·도착지는 저장하지 않는다. */
export function parseFeedback(body: unknown): Feedback | null {
  if (typeof body !== 'object' || body === null) return null;
  const { road, verdict } = body as Record<string, unknown>;
  if (typeof road !== 'string' || !findRoad(road)) return null;
  if (verdict !== 'match' && verdict !== 'differ') return null;
  return { road, verdict };
}

const config = () => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  return url && key ? { url, key } : null;
};

/** 저장할 곳이 없으면 버튼을 숨긴다. 눌러도 사라지는 의견을 받으면 안 된다. */
export const feedbackEnabled = () => config() !== null;

export async function saveFeedback(f: Feedback): Promise<boolean> {
  const c = config();
  if (!c) return false;
  try {
    const res = await fetch(`${c.url}/rest/v1/road_feedback`, {
      method: 'POST',
      headers: { apikey: c.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(f),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
