import { findRoad } from './roads';

export type Verdict = 'match' | 'differ';

/** 뭐가 달랐는지 모르면 고칠 수 없다. 개인 정보가 섞일 수 있는 자유 입력은 받지 않는다. */
export const REASONS = {
  easier: '생각보다 쉬웠어요',
  missed: '안 알려준 어려운 곳이 있었어요',
  route: '길 자체가 달랐어요',
} as const;
export type Reason = keyof typeof REASONS;

export type Feedback = { road: string; verdict: Verdict; reason: Reason | null };

/** 목록에 있는 길만 받는다. 사용자가 직접 넣은 출발지·도착지는 저장하지 않는다. */
export function parseFeedback(body: unknown): Feedback | null {
  if (typeof body !== 'object' || body === null) return null;
  const { road, verdict, reason = null } = body as Record<string, unknown>;
  if (typeof road !== 'string' || !findRoad(road)) return null;
  if (verdict === 'match') return reason === null ? { road, verdict, reason } : null;
  if (verdict !== 'differ' || typeof reason !== 'string' || !Object.hasOwn(REASONS, reason)) return null;
  return { road, verdict, reason: reason as Reason };
}

const config = () => {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  return url && key ? { url, key } : null;
};

/** 저장할 곳이 없으면 버튼을 숨긴다. 눌러도 사라지는 의견을 받으면 안 된다. */
export const feedbackEnabled = () => config() !== null;

async function call(query: string, init: RequestInit = {}): Promise<boolean> {
  const c = config();
  if (!c) return false;
  try {
    const res = await fetch(`${c.url}/rest/v1/road_feedback${query}`, {
      ...init,
      headers: { apikey: c.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error(`road_feedback ${res.status}:`, (await res.text()).slice(0, 300));
    return res.ok;
  } catch (e) {
    console.error('road_feedback:', e);
    return false;
  }
}

export const saveFeedback = (f: Feedback) => call('', { method: 'POST', body: JSON.stringify(f) });

/** 무료 디비는 일주일 동안 거의 안 쓰이면 멈춘다. 하루에 몇 번은 읽어서 깨워 둔다. */
export async function keepAwake(): Promise<boolean> {
  let ok = true;
  for (let i = 0; i < 5; i++) ok = (await call('?select=id&limit=1')) && ok;
  return ok;
}
