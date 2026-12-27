import { clockOf, roundaboutClockOf } from './score';
import { howOf, type How } from './howto';
import type { ScoreResult } from './types';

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
  /** 같은 종류는 방법도 같다. 화면은 종류마다 한 번만 설명한다 */
  how: How;
  /** 앞 안내를 지나고 준비할 수 있는 거리 */
  room: string;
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
        how: howOf(h.type, side),
        room: roomOf(h.distance, h.atMeters),
      };
    });
}

/** 옮길 거리가 얼마나 있는지. 초보가 제일 어려워하는 "언제 바꾸지"에 대한 답이다. */
export function roomOf(gapMeters: number, atMeters: number): string {
  if (gapMeters < TIGHT_M) {
    return atMeters === gapMeters ? '출발하자마자 바로 나옵니다' : `앞 안내에서 ${gapMeters}m 뒤, 아주 짧습니다`;
  }
  const from = atMeters === gapMeters ? '출발하고' : '앞 안내에서';
  const gap = gapMeters < 1000 ? `${Math.round(gapMeters / 10) * 10}m` : `${(gapMeters / 1000).toFixed(1)}km`;
  if (gapMeters <= 300) return `${from} ${gap} 뒤, 바로 준비하세요`;
  if (gapMeters < 500) return `${from} ${gap} 뒤`;
  return `${from} ${gap} 뒤, 여유 있습니다`;
}

/** "출발 1.2km 지점" */
export function atLabel(meters: number): string {
  return meters < 1000 ? `출발 후 ${Math.round(meters / 10) * 10}m` : `출발 후 ${(meters / 1000).toFixed(1)}km`;
}
