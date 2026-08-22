import { fetchCandidates } from './kakao';
import { TAGS, toRouteOptions } from './prefs';
import type { AvoidTag, Candidate, Coord, RouteOptions } from './types';

export type Plan = {
  /** 사용자 선택을 지킨 후보 중 가장 순한 것 */
  recommended: Candidate;
  /** 선택을 어겼을 때 더 순한 길이 있으면 그것. 없으면 null. */
  counter: Counter | null;
  all: Candidate[];
  tags: AvoidTag[];
};

export type Counter = {
  candidate: Candidate;
  /** 어긴 조건들 */
  broke: AvoidTag[];
  /** 점수가 얼마나 낮아지는가 (%) */
  gain: number;
  deltaDistance: number;
  deltaDuration: number;
  deltaToll: number;
};

/** 사용자 선택을 지킨 후보와, 무시한 후보를 나눠 만든다. */
function buildPlans(tags: AvoidTag[]): Array<{ label: string; options: RouteOptions; honors: boolean }> {
  const userAvoid = toRouteOptions(tags);
  const plans: Array<{ label: string; options: RouteOptions; honors: boolean }> = [
    // 선택을 지키는 쪽
    { label: '선택 반영', options: { ...userAvoid }, honors: true },
    { label: '선택 반영·최단', options: { ...userAvoid, priority: 'DISTANCE' }, honors: true },
    { label: '선택 반영·대안', options: { ...userAvoid, alternatives: true }, honors: true },
    // 선택을 무시하는 쪽 — 역제안 후보
    { label: '기본', options: {}, honors: tags.length === 0 },
    { label: '최단', options: { priority: 'DISTANCE' }, honors: tags.length === 0 },
    { label: '대안', options: { alternatives: true }, honors: tags.length === 0 },
  ];
  // 선택이 없으면 앞의 셋은 뒤의 셋과 같으므로 뺀다
  return tags.length ? plans : plans.slice(3);
}

/**
 * 후보가 그 조건을 지켰는지 채점 데이터로 검산한다.
 *
 * 주의: 전부 검산되지는 않는다. 스쿨존·페리는 안내 코드가 없어서 응답만 보고는
 * 알 수 없다. 그래서 판정은 "어느 옵션으로 만든 후보인가"(honors)를 1차 기준으로 쓰고,
 * 이 함수는 그걸 보강하는 용도다 — 지켰다고 만든 후보가 실제로는 안 지킨 경우를 잡는다.
 */
function violations(c: Candidate, tags: AvoidTag[]): AvoidTag[] {
  return tags.filter((t) => {
    const spec = TAGS[t];
    if (spec.alley) return c.score.alleyMeters > 300;
    if (!spec.types) return false; // 검산 불가 (스쿨존 등)
    return spec.types.some((ty) => (c.score.counts[ty] ?? 0) > 0);
  });
}

export async function plan(
  origin: Coord,
  destination: Coord,
  tags: AvoidTag[] = [],
): Promise<Plan> {
  const specs = buildPlans(tags);
  const settled = await Promise.all(
    specs.map(async (p) => {
      try {
        const cs = await fetchCandidates(p.label, origin, destination, p.options, {
          emphasize: tags,
        });
        return cs.map((c) => ({ c, honors: p.honors }));
      } catch {
        return [];
      }
    }),
  );
  const flat = settled.flat();
  if (flat.length === 0) throw new Error('후보를 하나도 받지 못했습니다.');

  const cheapest = (xs: Candidate[]) => xs.reduce((a, b) => (b.score.total < a.score.total ? b : a));

  // 지킨 후보 = 지키라고 만들었고(honors), 검산에서도 위반이 없는 것
  const honored = flat.filter((f) => f.honors && violations(f.c, tags).length === 0);
  const broken = flat.filter((f) => !f.honors || violations(f.c, tags).length > 0);
  const all = flat.map((f) => f.c);
  const recommended = cheapest((honored.length ? honored : flat).map((f) => f.c));

  // 역제안 — 조건을 어기면 더 순해지는가.
  // 점수로 검산되지 않는 조건(스쿨존)도 다뤄야 하므로 honors 를 기준으로 삼는다.
  let counter: Counter | null = null;
  const pool = broken.map((f) => f.c).filter((c) => c !== recommended);
  if (pool.length && tags.length) {
    const best = cheapest(pool);
    const gain = ((recommended.score.total - best.score.total) / recommended.score.total) * 100;
    // 5% 미만은 채점 오차 범위로 보고 말하지 않는다
    if (gain >= 5) {
      const detected = violations(best, tags);
      counter = {
        candidate: best,
        broke: detected.length ? detected : tags,
        gain,
        deltaDistance: best.distance - recommended.distance,
        deltaDuration: best.duration - recommended.duration,
        deltaToll: best.toll - recommended.toll,
      };
    }
  }

  return { recommended, counter, all, tags };
}
