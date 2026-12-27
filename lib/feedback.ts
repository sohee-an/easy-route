import { findRoad } from './roads';
import { siteUrl } from './site';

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

/** 노션의 "쉬운 길 답변" 표. 주소일 뿐이라 키가 없으면 열 수 없다. */
const NOTION_TABLE = '443d9ab9-9d63-819b-ae2b-000b1eb76690';
const token = () => process.env.NOTION_TOKEN?.trim() || null;

/** 저장할 곳이 없으면 버튼을 숨긴다. 눌러도 사라지는 의견을 받으면 안 된다. */
export const feedbackEnabled = () => token() !== null;

/** 노션 표의 칸 이름과 같아야 한다. 표에서 이름을 바꾸면 저장이 실패한다. */
export function toNotionRow({ road, verdict, reason }: Feedback) {
  const r = findRoad(road)!;
  return {
    길: { title: [{ text: { content: `${r.from} → ${r.to}` } }] },
    답: { select: { name: verdict === 'match' ? '맞았어요' : '달랐어요' } },
    ...(reason && { '뭐가 달랐나': { select: { name: REASONS[reason] } } }),
    페이지: { url: `${siteUrl()}/road/${road}` },
  };
}

export async function saveFeedback(f: Feedback): Promise<boolean> {
  const key = token();
  if (!key) return false;
  try {
    const res = await fetch(`${process.env.NOTION_API ?? 'https://api.notion.com'}/v1/pages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2025-09-03',
      },
      body: JSON.stringify({
        parent: { type: 'data_source_id', data_source_id: NOTION_TABLE },
        properties: toNotionRow(f),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error(`노션 저장 ${res.status}:`, (await res.text()).slice(0, 300));
    return res.ok;
  } catch (e) {
    console.error('노션 저장:', e);
    return false;
  }
}
