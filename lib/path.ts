import { distanceM } from './geo';
import type { Candidate, Coord } from './types';

/** [경도, 위도] 쌍의 배열. 클라이언트로 넘기므로 짧을수록 좋다. */
export type Path = [number, number][];

/**
 * `roads[].vertexes` 는 [x1,y1,x2,y2,…] 로 평평하게 온다.
 * 그대로 넘기면 25km 경로가 수천 점이 되므로 도심 확대 수준에서 모양이 유지되는 선에서 솎는다.
 */
export function pathOf(candidate: Candidate, minGapM = 15): Path {
  const out: Path = [];
  let last: Coord | null = null;

  for (const road of candidate.roads) {
    const v = road.vertexes ?? [];
    for (let i = 0; i + 1 < v.length; i += 2) {
      const p: Coord = { x: v[i], y: v[i + 1] };
      if (last && distanceM(last, p) < minGapM) continue;
      out.push([p.x, p.y]);
      last = p;
    }
  }

  // 마지막 점을 살리지 않으면 선이 목적지 앞에서 끊긴다
  const tail = candidate.roads.at(-1)?.vertexes;
  if (tail && tail.length >= 2) {
    const end: [number, number] = [tail[tail.length - 2], tail[tail.length - 1]];
    const prev = out.at(-1);
    if (!prev || prev[0] !== end[0] || prev[1] !== end[1]) out.push(end);
  }

  return out;
}
