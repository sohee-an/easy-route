import { distanceM, perpendicularOffset } from './geo';
import { getWaypointDirections, toCandidate } from './kakao';
import { TAGS } from './prefs';
import type { AvoidTag, Candidate, Coord, ScoreOptions } from './types';

/** 이 거리 안에 안내 지점이 없으면 피한 것으로 본다. */
const AVOIDED_M = 120;

/** 시도할 우회 폭. 좁으면 같은 길로 되돌아오고, 넓으면 엉뚱하게 돈다. */
const OFFSETS_M = [400, -400, 900, -900, 1800, -1800];

/**
 * 우회 대상. 안내 지점이 보통이지만, 골목처럼 안내가 안 생기는 구간은
 * 도로 좌표로 직접 지정한다 — 그때는 방향도 같이 들고 온다.
 */
export type Target = { x: number; y: number; label: string; dir?: [Coord, Coord] };

export type Detour = {
  target: Target;
  /** 그 지점을 실제로 피한 후보들 (점수 낮은 순) */
  candidates: Candidate[];
  /** 시도했지만 같은 지점으로 되돌아온 수 */
  returned: number;
};

/**
 * 우회할 지점을 고른다.
 *
 * 골목은 안내 지점이 생기지 않아 hits 에 없다. types 만 보면 골목 태그가
 * 통째로 무시되므로 alleyHits 를 따로 본다.
 */
export function pickTarget(base: Candidate, tags: AvoidTag[] = []): Target | null {
  if (tags.some((t) => TAGS[t].alley)) {
    const worst = base.score.alleyHits[0]; // points 내림차순으로 정렬돼 있다
    if (worst) return { x: worst.at.x, y: worst.at.y, label: worst.name, dir: worst.dir };
  }

  const wanted = new Set(tags.flatMap((t) => TAGS[t].types ?? []));
  const pool = wanted.size ? base.score.hits.filter((h) => wanted.has(h.type)) : base.score.hits;
  if (pool.length === 0) return null;
  const h = pool.reduce((a, b) => (b.points > a.points ? b : a));
  return { x: h.x, y: h.y, label: h.label };
}

/** 앞뒤 안내 지점으로 진행 방향을 잡는다. 대상이 방향을 들고 있으면 그걸 쓴다. */
function headingAround(base: Candidate, target: Target): [Coord, Coord] {
  if (target.dir) return target.dir;
  const gs = base.guides;
  const i = gs.findIndex((g) => g.x === target.x && g.y === target.y);
  const prev = gs[Math.max(0, i - 1)] ?? gs[0];
  const next = gs[Math.min(gs.length - 1, i + 1)] ?? gs[gs.length - 1];
  return [
    { x: prev.x, y: prev.y },
    { x: next.x, y: next.y },
  ];
}

/** 그 조작을 실제로 피했는가. */
function avoided(c: Candidate, target: Target): boolean {
  return c.guides.every((g) => distanceM({ x: g.x, y: g.y }, { x: target.x, y: target.y }) > AVOIDED_M);
}

/**
 * 진행 방향의 수직으로 경유지를 뿌려 강제로 돌린다.
 * 심었다고 반드시 피해지지 않으므로, 여전히 그 지점을 지나면 버린다.
 */
export async function detourAround(
  origin: Coord,
  destination: Coord,
  base: Candidate,
  target: Target,
  scoreOptions: ScoreOptions = {},
): Promise<Detour> {
  const [from, to] = headingAround(base, target);
  const at: Coord = { x: target.x, y: target.y };

  const results = await Promise.all(
    OFFSETS_M.map(async (m) => {
      const wp = perpendicularOffset(from, to, at, m);
      try {
        const res = await getWaypointDirections(origin, destination, [wp]);
        const route = res.routes.find((r) => r.result_code === 0);
        if (!route) return null;
        const side = m > 0 ? '왼' : '오';
        return toCandidate(`우회 ${side}${Math.abs(m)}m`, {}, route, scoreOptions);
      } catch {
        return null;
      }
    }),
  );

  const got = results.filter((c): c is Candidate => c !== null);
  const ok = got.filter((c) => avoided(c, target));

  // 사실상 같은 길이 여러 개 나오므로 거리로 접는다
  const seen = new Set<number>();
  const unique = ok.filter((c) => {
    const k = Math.round(c.distance / 50);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return {
    target,
    candidates: unique.sort((a, b) => a.score.total - b.score.total),
    returned: got.length - ok.length,
  };
}
