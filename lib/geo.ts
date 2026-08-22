import type { Coord } from './types';

const M_PER_DEG_LAT = 111_320;

const rad = (d: number) => (d * Math.PI) / 180;

/** 두 좌표 사이 거리(m). 짧은 거리에서 충분한 평면 근사. */
export function distanceM(a: Coord, b: Coord): number {
  const mx = (a.x - b.x) * M_PER_DEG_LAT * Math.cos(rad((a.y + b.y) / 2));
  const my = (a.y - b.y) * M_PER_DEG_LAT;
  return Math.hypot(mx, my);
}

/** 진행 방향의 수직으로 벗어난 점. meters 부호가 좌우를 가른다. */
export function perpendicularOffset(from: Coord, to: Coord, at: Coord, meters: number): Coord {
  const cos = Math.cos(rad(at.y));
  const dx = (to.x - from.x) * cos;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) return at;
  const px = -dy / len;
  const py = dx / len;
  return {
    x: at.x + (px * meters) / (M_PER_DEG_LAT * cos),
    y: at.y + (py * meters) / M_PER_DEG_LAT,
  };
}
