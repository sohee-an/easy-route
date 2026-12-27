import { MVP_TAGS } from './prefs';
import type { AvoidTag, Coord } from './types';

/**
 * 검색 조건을 URL에 담는다. 조건이 URL에 있으면 링크가 그대로 공유되고,
 * 재탐색도 링크 이동이면 된다.
 */
export type Search = {
  origin: Coord;
  destination: Coord;
  originName: string;
  destinationName: string;
  tags: AvoidTag[];
};

const coord = (s: string | undefined): Coord | null => {
  const m = s?.match(/^(-?[\d.]+),(-?[\d.]+)$/);
  return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
};

/** 좌표가 없으면 null — 검색 화면으로 보낸다. */
export function parseSearch(params: Record<string, string | string[] | undefined>): Search | null {
  const one = (k: string) => (Array.isArray(params[k]) ? params[k][0] : params[k]);
  const origin = coord(one('o'));
  const destination = coord(one('d'));
  if (!origin || !destination) return null;

  const raw = one('t')?.split(',').filter(Boolean) ?? [];
  const tags = raw.filter((t): t is AvoidTag => (MVP_TAGS as string[]).includes(t));

  return {
    origin,
    destination,
    originName: one('on') || '출발지',
    destinationName: one('dn') || '도착지',
    tags,
  };
}

export function toQuery(s: Search): string {
  const p = new URLSearchParams({
    o: `${s.origin.x},${s.origin.y}`,
    d: `${s.destination.x},${s.destination.y}`,
  });
  if (s.originName && s.originName !== '출발지') p.set('on', s.originName);
  if (s.destinationName && s.destinationName !== '도착지') p.set('dn', s.destinationName);
  if (s.tags.length) p.set('t', s.tags.join(','));
  return p.toString();
}

/** 출발과 도착을 바꾼 주소. 이름이 없던 곳은 기본 이름도 자리에 맞게 바꾼다. */
export function returnHref(s: Search): string {
  return `/result?${toQuery({
    origin: s.destination,
    destination: s.origin,
    originName: s.destinationName === '도착지' ? '출발지' : s.destinationName,
    destinationName: s.originName === '출발지' ? '도착지' : s.originName,
    tags: s.tags,
  })}`;
}

export function withTagToggled(s: Search, tag: AvoidTag): string {
  const tags = s.tags.includes(tag) ? s.tags.filter((t) => t !== tag) : [...s.tags, tag];
  return `/result?${toQuery({ ...s, tags })}`;
}

/** 연습 코스의 출발지. 저장하지 않고 주소에만 둔다. */
export function parseHome(
  params: Record<string, string | string[] | undefined>,
): { name: string; coord: Coord } | null {
  const one = (k: string) => (Array.isArray(params[k]) ? params[k][0] : params[k]);
  const at = coord(one('o'));
  return at && { name: one('on') || '출발지', coord: at };
}

export function toHomeQuery(home: { name: string; coord: Coord }): string {
  return new URLSearchParams({ o: `${home.coord.x},${home.coord.y}`, on: home.name }).toString();
}
