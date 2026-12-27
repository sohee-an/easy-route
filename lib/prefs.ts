import type { Avoid, AvoidTag, RouteOptions } from './types';

/**
 * 사용자가 고르는 회피 조건. `api` 가 있으면 카카오가 직접 피해주고,
 * 없으면 채점 가중치와 경유지 우회로만 다룰 수 있다.
 */
export type TagSpec = {
  label: string;
  api?: Avoid;
  types?: number[];
  alley?: boolean;
  hint: string;
  /**
   * 응답으로 회피 여부를 검산할 수 있는가. 스쿨존은 안내 코드가 없어 확인할 방법이
   * 없다 — 확인 못 한 것을 "피했습니다"로 표시하면 거짓말이 된다.
   */
  verifiable: boolean;
};

export const TAGS: Record<AvoidTag, TagSpec> = {
  uturn: { label: '유턴', api: 'uturn', types: [3, 23], hint: '한 번에 못 돌면 뒤가 밀린다', verifiable: true },
  motorway: {
    label: '고속도로',
    api: 'motorway',
    types: [7, 8, 9, 10, 11, 12, 49],
    hint: '합류하면서 옆을 봐야 한다',
    verifiable: true,
  },
  schoolzone: {
    label: '어린이보호구역',
    api: 'schoolzone',
    hint: '사고가 나면 처벌이 무겁다',
    verifiable: false, // 안내 코드가 없어 응답으로는 확인 불가
  },
  toll: {
    label: '통행료',
    api: 'toll',
    types: [84],
    hint: '하이패스 차로를 잘못 타면 곤란하다',
    verifiable: true,
  },

  // 아래는 API 옵션이 없다 — 채점과 경유지 우회로만 다룬다
  laneChange: {
    label: '차로 변경',
    types: [5, 6, 7, 8, 9, 10, 11, 12, 42, 43, 44, 45, 46, 47, 49, 82, 83],
    hint: '분기·합류에서 차로를 옮겨야 하는 지점',
    verifiable: true,
  },
  alley: { label: '좁은 길·골목', alley: true, hint: '양쪽 주차 차량, 마주 오는 차', verifiable: true },
  leftTurn: {
    label: '좌회전',
    types: [1, 5, 24, 25, 26, 27, 28, 82],
    hint: '맞은편 차 사이로 판단해야 한다',
    verifiable: true,
  },
  roundabout: {
    label: '회전교차로',
    types: [70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81],
    hint: '진입 타이밍과 진출 차로를 동시에 봐야 한다',
    verifiable: true,
  },
};

/**
 * 사용자에게 고르게 할 조건. 나머지는 정의만 두고 노출하지 않는다 —
 * 통행료는 난이도 축이 아니고, 좌회전은 차로 변경과 겹치고, 회전교차로는
 * 수도권에 거의 없고, 어린이보호구역은 검산이 안 된다.
 */
export const MVP_TAGS: AvoidTag[] = ['laneChange', 'motorway', 'uturn', 'alley'];

export const API_TAGS = (Object.keys(TAGS) as AvoidTag[]).filter((t) => TAGS[t].api);
export const SCORE_TAGS = (Object.keys(TAGS) as AvoidTag[]).filter((t) => !TAGS[t].api);

export function toRouteOptions(tags: AvoidTag[]): RouteOptions {
  const avoid = tags.map((t) => TAGS[t].api).filter((a): a is Avoid => !!a);
  return avoid.length ? { avoid } : {};
}

export function emphasisOf(tags: AvoidTag[], factor = 2): { types: Record<number, number>; alley: number } {
  const types: Record<number, number> = {};
  let alley = 1;
  for (const t of tags) {
    const spec = TAGS[t];
    for (const ty of spec.types ?? []) types[ty] = Math.max(types[ty] ?? 1, factor);
    if (spec.alley) alley = factor;
  }
  return { types, alley };
}
