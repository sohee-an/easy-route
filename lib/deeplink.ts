import type { Candidate, Coord } from './types';

/**
 * ⚠ 좌표 순서가 REST API와 반대다.
 *   REST API  경도,위도   ·   URL 스킴  위도,경도
 *   API 응답 좌표를 그대로 넣으면 엉뚱한 위치로 간다.
 */
const latLng = (c: Coord) => `${c.y},${c.x}`;

/** vp, vp2 … vp5 — 문서상 최대 5개. 넘기면 무시되므로 여기서 자른다. */
export const MAX_WAYPOINTS = 5;

/**
 * 경유지를 심어야 카카오맵이 우리가 고른 길을 재현한다 —
 * 목적지만 넘기면 자기 알고리즘으로 다시 계산해 버린다.
 */
export function waypointsFor(candidate: Candidate, max = MAX_WAYPOINTS): Coord[] {
  const turns = candidate.guides.filter((g) => g.type !== 100 && g.type !== 101 && g.type !== 29);
  if (turns.length <= max) return turns.map((g) => ({ x: g.x, y: g.y }));

  // 한쪽에 몰리면 나머지 구간이 안 묶이므로 누적 거리로 고르게 뽑는다
  const total = candidate.distance;
  const picked: Coord[] = [];
  let acc = 0;
  let next = total / (max + 1);
  for (const g of turns) {
    acc += g.distance;
    if (acc >= next && picked.length < max) {
      picked.push({ x: g.x, y: g.y });
      next += total / (max + 1);
    }
  }
  return picked;
}

/** 앱 스킴과 웹 링크가 파라미터 형식을 공유한다. */
function routeParams(origin: Coord, destination: Coord, waypoints: Coord[]): string {
  const params = [`sp=${latLng(origin)}`, `ep=${latLng(destination)}`];
  waypoints.slice(0, MAX_WAYPOINTS).forEach((w, i) => {
    params.push(`${i === 0 ? 'vp' : `vp${i + 1}`}=${latLng(w)}`);
  });
  params.push('by=car');
  return params.join('&');
}

/** 앱으로 여는 스킴. 카카오맵이 설치돼 있어야 한다. */
export function kakaoNaviScheme(origin: Coord, destination: Coord, waypoints: Coord[] = []): string {
  return `kakaomap://route?${routeParams(origin, destination, waypoints)}`;
}

/**
 * 앱이 없어도 열리는 웹 링크. `map.kakao.com/link/to/…` 를 쓰면 안 된다 —
 * 경유지를 못 받아서 우리가 고른 길이 통째로 날아간다.
 */
export function kakaoWebLink(origin: Coord, destination: Coord, waypoints: Coord[] = []): string {
  return `https://m.map.kakao.com/scheme/route?${routeParams(origin, destination, waypoints)}`;
}

/** 고른 후보를 여는 링크 한 쌍. */
export function linksFor(origin: Coord, destination: Coord, candidate: Candidate) {
  const waypoints = waypointsFor(candidate);
  return {
    app: kakaoNaviScheme(origin, destination, waypoints),
    web: kakaoWebLink(origin, destination, waypoints),
    waypoints,
  };
}
