import type {
  AlleyHit,
  Coord,
  Road,
  RoadClass,
  ScoreHit,
  ScoreOptions,
  ScoreResult,
  Section,
} from './types';
import { emphasisOf } from './prefs';

/**
 * 안내 코드표. 두 계열은 실측으로 규칙이 확인됐다 (scripts/codes.ts):
 *   일반 방향  = 17 + 시각    회전교차로 = 69 + 시각
 * 12시=29 가 따로 실측해둔 "직진"과 맞아떨어지는 것이 검산점이다.
 */
const CLOCK = ['12시', '1시', '2시', '3시', '4시', '5시', '6시', '7시', '8시', '9시', '10시', '11시'];

/** 일반 방향 안내(18~29)의 시각. */
export function clockOf(type: number): number | null {
  if (type >= 18 && type <= 29) return type === 29 ? 12 : type - 17;
  return null;
}

/** 회전교차로 안내(70~81)의 진출 시각. */
export function roundaboutClockOf(type: number): number | null {
  if (type >= 70 && type <= 81) return type === 81 ? 12 : type - 69;
  return null;
}

const BASE_LABEL: Record<number, string> = {
  100: '출발지',
  101: '목적지',
  0: '직진',
  1: '좌회전',
  2: '우회전',
  3: '유턴',
  5: '왼쪽 방향',
  6: '오른쪽 방향',
  7: '고속도로 출구',
  8: '고속도로 출구(왼쪽)',
  9: '고속도로 출구(오른쪽)',
  10: '고속도로 입구',
  11: '고속도로 입구(왼쪽)',
  12: '고속도로 입구(오른쪽)',
  14: '고가도로 진입',
  15: '지하차도 진입',
  16: '고가도로 옆길',
  17: '지하차도 옆길',
  42: '도시고속 출구',
  43: '도시고속 출구(왼쪽)',
  44: '도시고속 출구(오른쪽)',
  45: '도시고속 입구',
  46: '도시고속 입구(왼쪽)',
  47: '도시고속 입구(오른쪽)',
  49: '고속도로 진입(오른쪽)',
  82: '왼쪽 직진',
  83: '오른쪽 직진',
  84: '톨게이트',
  85: '원톨링',
};

export function labelOf(type: number): string {
  const base = BASE_LABEL[type];
  if (base) return base;
  const c = clockOf(type);
  if (c !== null) return `${CLOCK[c % 12]} 방향`;
  const r = roundaboutClockOf(type);
  if (r !== null) return `회전교차로 ${CLOCK[r % 12]}`;
  return `미확인(${type})`;
}

/**
 * 초보 난이도 가중치. 기준점은 우회전 1 / 좌회전 3 / 유턴 6이고
 * 시계 방향 안내는 그 사이를 보간한다. 아직 실주행 검증 전이다.
 */
const CLOCK_WEIGHT: Record<number, number> = {
  12: 0, // 직진
  1: 1,
  2: 1,
  3: 1, // 우회전급
  4: 1.5,
  5: 2.5,
  6: 6, // 사실상 유턴
  7: 5,
  8: 4,
  9: 3, // 좌회전급
  10: 2.5,
  11: 2,
};

/** 회전교차로. 멀리 도는 진출일수록 가산. */
function roundaboutWeight(clock: number): number {
  return clock >= 6 && clock <= 11 ? 5 : 4;
}

const BASE_WEIGHT: Record<number, number> = {
  0: 0, // 직진
  1: 3, // 좌회전
  2: 1, // 우회전
  3: 6, // 유턴
  5: 4, // 왼쪽 방향 (차로 변경)
  6: 2, // 오른쪽 방향
  7: 3, // 고속도로 출구 (방향 표시 없음) — 왼쪽·오른쪽의 사이
  8: 5, // 고속도로 출구 (왼쪽)
  9: 2, // 고속도로 출구 (오른쪽) — 차로를 왼쪽으로 옮길 필요가 없다
  10: 5, // 고속도로 입구
  11: 6, // 고속도로 입구 (왼쪽)
  12: 5, // 고속도로 입구 (오른쪽)
  14: 2,
  15: 2,
  16: 2,
  17: 2, // 고가·지하차도
  42: 3, // 도시고속 출구 (방향 표시 없음)
  43: 4, // 도시고속 출구 (왼쪽)
  44: 2, // 도시고속 출구 (오른쪽)
  45: 3, // 도시고속 입구
  46: 4, // 도시고속 입구 (왼쪽)
  47: 3, // 도시고속 입구 (오른쪽)
  49: 5, // 고속도로 진입 (오른쪽)
  82: 2,
  83: 2, // 왼쪽/오른쪽 직진
  84: 1, // 톨게이트
  85: 0, // 원톨링 — 멈추거나 차로를 고를 일이 없다
  100: 0,
  101: 0,
};

/** 주의 목록에 올라가는 최소 점수(hazard.ts)와 같게 둔다. */
const UNKNOWN_WEIGHT = 2.5;

export function weightOf(type: number): number | null {
  if (type in BASE_WEIGHT) return BASE_WEIGHT[type];
  const c = clockOf(type);
  if (c !== null) return CLOCK_WEIGHT[c];
  const r = roundaboutClockOf(type);
  if (r !== null) return roundaboutWeight(r);
  return null;
}

/** 직전 안내 지점과의 간격 배수 — 차로를 옮길 여유가 없을수록 비싸진다. */
export function rushFactor(distance: number): number {
  if (distance < 150) return 2.5;
  if (distance < 300) return 1.6;
  if (distance < 600) return 1.2;
  return 1;
}

/**
 * 도로명 접미사로 도로 등급을 판정한다. API가 차로 수를 안 줘서 쓰는 대리 지표다.
 * 도로명주소법 시행령 기준으로 대로는 왕복 8차로 이상, 로는 2~7차로, 길은 폭 12m 미만.
 */
export function roadClassOf(name: string): RoadClass {
  if (!name) return '미상';
  if (/(고속도로|고속국도)/.test(name)) return '고속';
  if (/번길$/.test(name)) return '번길';
  if (/길$/.test(name)) return '길';
  if (/대로$/.test(name)) return '대로';
  if (/로$/.test(name)) return '로';
  return '미상';
}

/** 왼쪽 계열 조작 — 그쪽 차로로 미리 옮겨야 하는 것들. */
function isLeftward(type: number): boolean {
  if ([1, 5, 8, 11, 43, 46, 82].includes(type)) return true;
  const c = clockOf(type);
  if (c !== null) return c >= 6 && c <= 11;
  const r = roundaboutClockOf(type);
  if (r !== null) return r >= 6 && r <= 11;
  return false;
}

/**
 * 도로 등급별 차로 변경 부담 배수.
 * 차로가 많으면 여러 번 옮겨야 하지만 적으면 끼어들 갭이 없다 — 상쇄되므로
 * 1.5배 이상 벌리지 않는다.
 */
const LANE_SCALE: Record<RoadClass, number> = {
  대로: 1.5,
  로: 1.0,
  고속: 1.0,
  미상: 1.0,
  길: 0.7,
  번길: 0.7,
};

/**
 * 골목 조각의 중간 지점과 진행 방향. 우회 경유지를 어디에 뿌릴지 정하는 데 쓴다.
 * vertexes 는 [x1,y1,x2,y2,…] 로 평평하게 온다.
 */
function anchorOf(road: Road): { at: Coord; dir: [Coord, Coord] } {
  const v = road.vertexes ?? [];
  const pts: Coord[] = [];
  for (let i = 0; i + 1 < v.length; i += 2) pts.push({ x: v[i], y: v[i + 1] });
  if (pts.length === 0) return { at: { x: 0, y: 0 }, dir: [{ x: 0, y: 0 }, { x: 0, y: 0 }] };
  const mid = pts[Math.floor(pts.length / 2)];
  return { at: mid, dir: [pts[0], pts[pts.length - 1]] };
}

/** 골목 주행 가산 (점/m). 500m 번길 = 4점 ≈ 좌회전 1.3회로 맞췄다. */
const ALLEY_RATE: Partial<Record<RoadClass, number>> = { 번길: 0.008, 길: 0.005 };

/**
 * 출발·도착에 붙은 골목은 빼고 센다. 집이 골목 안이면 어느 경로를 골라도 지나므로
 * 경로가 아니라 목적지의 문제다 — 안 빼면 모든 후보에 같은 점수가 얹혀 비교만 흐려진다.
 */
function throughRoads(roads: Road[]): Road[] {
  let a = 0;
  let b = roads.length - 1;
  const isAlley = (r: Road) => ALLEY_RATE[roadClassOf(r.name)] !== undefined || !r.name;
  while (a <= b && isAlley(roads[a])) a++;
  while (b >= a && isAlley(roads[b])) b--;
  return roads.slice(a, b + 1);
}

/**
 * 경로 채점. 총점과 함께 지점별 기여 내역을 돌려준다 — 튜닝과 근거 표시가 같은 데이터를 쓴다.
 *
 * road_index 는 실측상 "조작 후 진입하는 도로"를 가리킨다. 차로를 몇 번 옮겨야 하는지는
 * 직전 도로가 결정하므로 roads[road_index - 1] 을 접근 도로로 본다.
 */
export function scoreRoute(sections: Section[], opts: ScoreOptions = {}): ScoreResult {
  const { laneScaling = true, alleyPenalty = true, emphasize = [], emphasisFactor = 2 } = opts;
  const emphasis = emphasisOf(emphasize, emphasisFactor);
  const hits: ScoreHit[] = [];
  const counts: Record<number, number> = {};
  const unknown = new Set<number>();
  const alleyHits: AlleyHit[] = [];
  let guidePoints = 0;
  let alleyPoints = 0;
  let alleyMeters = 0;
  let base = 0;
  let travelled = 0; // 출발지부터의 누적 거리

  for (const sec of sections) {
    const roads = sec.roads ?? [];
    const guides = sec.guides ?? [];

    guides.forEach((g, k) => {
      // 가중치와 무관하게 누적해야 채점에서 빠진 안내(직진 등)의 거리도 반영된다
      travelled += g.distance;
      counts[g.type] = (counts[g.type] ?? 0) + 1;

      const known = weightOf(g.type);
      if (known === null) unknown.add(g.type);
      // 모르는 코드를 빼면 고속도로 합류 같은 지점이 조용히 사라진다. 카카오 문구라도 보여준다
      const weight = known ?? UNKNOWN_WEIGHT;
      if (weight === 0) return;

      const approach = roads[Math.max(0, g.road_index - 1)];
      const roadClass = roadClassOf(approach?.name ?? '');
      const laneScale =
        laneScaling && isLeftward(g.type) ? LANE_SCALE[roadClass] : 1;

      const rush = rushFactor(g.distance);
      const points = weight * rush * laneScale * (emphasis.types[g.type] ?? 1);
      guidePoints += points;

      hits.push({
        index: base + k,
        type: g.type,
        label: known === null ? g.guidance : labelOf(g.type),
        guidance: g.guidance,
        distance: g.distance,
        atMeters: Math.round(travelled),
        weight,
        rush,
        roadClass,
        laneScale,
        points,
        x: g.x,
        y: g.y,
      });
    });
    base += guides.length;

    if (alleyPenalty) {
      const merged = new Map<string, { cls: RoadClass; m: number; longest: Road }>();
      for (const r of throughRoads(roads)) {
        const cls = roadClassOf(r.name);
        if (!(cls in ALLEY_RATE)) continue;
        const cur = merged.get(r.name);
        if (!cur) merged.set(r.name, { cls, m: r.distance, longest: r });
        else {
          cur.m += r.distance;
          if (r.distance > cur.longest.distance) cur.longest = r;
        }
      }
      for (const [name, v] of merged) {
        const pts = v.m * (ALLEY_RATE[v.cls] ?? 0) * emphasis.alley;
        alleyMeters += v.m;
        alleyPoints += pts;
        alleyHits.push({ name, roadClass: v.cls, meters: v.m, points: pts, ...anchorOf(v.longest) });
      }
    }
  }

  alleyHits.sort((a, b) => b.points - a.points);
  const round = (n: number) => Math.round(n * 10) / 10;

  return {
    total: round(guidePoints + alleyPoints),
    hits,
    counts,
    guideCount: hits.length,
    unknownTypes: [...unknown].sort((a, b) => a - b),
    guidePoints: round(guidePoints),
    alleyPoints: round(alleyPoints),
    alleyMeters: Math.round(alleyMeters),
    alleyHits,
  };
}

/** 점수 기여가 큰 순으로 상위 n개. */
export function topContributors(score: ScoreResult, n = 5): ScoreHit[] {
  return [...score.hits].sort((a, b) => b.points - a.points).slice(0, n);
}
