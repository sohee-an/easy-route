import { clockOf, roundaboutClockOf } from './score';
import type { ScoreHit, ScoreResult } from './types';

/**
 * 출발 전에 미리 알려줄 지점. 채점과 달리 이쪽은 검증이 필요 없다 —
 * 유턴이 1.2km 지점에 있다는 건 가중치가 맞든 틀리든 참이다.
 */
export type Hazard = {
  x: number;
  y: number;
  label: string;
  guidance: string;
  /** 표지판에서 찾을 이름. 카카오 문구에 없으면 빈 문자열 */
  toward: string;
  /** 처음부터 보여줄 지점인가. 나머지는 "더 보기"로 펼친다 */
  main: boolean;
  atMeters: number;
  gapMeters: number;
  side: 'left' | 'right' | 'none';
  tight: boolean;
  advice: string;
};

const LEFT = new Set([1, 5, 8, 11, 43, 46, 82]);
const RIGHT = new Set([2, 6, 9, 12, 44, 47, 49, 83]);

function sideOf(type: number): Hazard['side'] {
  if (LEFT.has(type)) return 'left';
  if (RIGHT.has(type)) return 'right';
  const c = clockOf(type) ?? roundaboutClockOf(type);
  if (c === null || c === 12) return 'none';
  return c >= 6 && c <= 11 ? 'left' : 'right';
}

/** 차로를 옮길 여유가 없는 기준. 채점의 간격 배수와 같은 선을 쓴다. */
const TIGHT_M = 150;

function adviceFor(hit: ScoreHit, side: Hazard['side'], tight: boolean): string {
  if (hit.type === 3 || hit.type === 23) {
    return '유턴 구간';
  }
  if (roundaboutClockOf(hit.type) !== null) return '회전교차로, 진입 전에 속도를 줄이세요';
  if ([10, 11, 12, 45, 46, 47, 49].includes(hit.type)) return '합류 구간, 가속하면서 옆을 봐야 합니다';
  if (side === 'left') {
    return tight ? '왼쪽 차로로, 여유가 짧습니다' : '미리 왼쪽 차로로 붙으세요';
  }
  if (side === 'right') {
    return tight ? '오른쪽 차로로, 여유가 짧습니다' : '미리 오른쪽 차로로 붙으세요';
  }
  return ''; // 간격이 짧다는 말은 화면이 따로 붙인다
}

/** "판교IC 방면으로 좌회전" → "판교IC 방면". 운전 중에 셀 수 없는 km 대신 표지판에서 찾을 말이다. */
export function towardOf(guidance: string): string {
  const name = guidance.match(/^(.+?) 방면으로 /)?.[1];
  // 카카오는 이름을 빈칸과 쉼표로 섞어 잇는다
  return name ? `${name.split(/[\s,]+/).join(', ')} 방면` : '';
}

/** 한두 곳만 숨기면 버튼만 늘어난다. 그 정도는 처음부터 다 보여준다. */
const SPARE = 2;

/**
 * 조심할 지점을 가는 순서대로 전부 돌려준다. 우회전 한 번까지 넣으면 소음이 되므로 쉬운 건 뺀다.
 * 많으면 어려운 것부터 max 개에만 main 을 붙인다. 숨기는 게 있다는 건 화면이 꼭 말해야 한다.
 */
export function hazardsOf(score: ScoreResult, max = 6): Hazard[] {
  const picked = score.hits.filter((h) => h.points >= 2.5 || h.distance < TIGHT_M);
  const main = new Set(
    picked.length <= max + SPARE ? picked : [...picked].sort((a, b) => b.points - a.points).slice(0, max),
  );

  return picked
    .sort((a, b) => a.atMeters - b.atMeters)
    .map((h) => {
      const side = sideOf(h.type);
      const tight = h.distance < TIGHT_M;
      return {
        x: h.x,
        y: h.y,
        label: h.label,
        guidance: h.guidance,
        // 모르는 코드는 문구 전체가 이미 이름 자리에 나온다
        toward: h.label === h.guidance ? '' : towardOf(h.guidance),
        main: main.has(h),
        atMeters: h.atMeters,
        gapMeters: h.distance,
        side,
        tight,
        advice: adviceFor(h, side, tight),
      };
    });
}

/** "출발 1.2km 지점" */
export function atLabel(meters: number): string {
  return meters < 1000 ? `출발 후 ${Math.round(meters / 10) * 10}m` : `출발 후 ${(meters / 1000).toFixed(1)}km`;
}
