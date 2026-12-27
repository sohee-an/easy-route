import { detourAround, pickTarget } from './detour';
import { fetchCandidates } from './kakao';
import { TAGS, toRouteOptions } from './prefs';
import type { Avoid, AvoidTag, Candidate, Coord, RouteOptions } from './types';

/** 하나를 추천하지 않고 "시간을 더 쓰면 이만큼 순해진다"의 목록을 준다. */
export type Choice = {
  candidate: Candidate;
  deltaDuration: number;
  deltaDistance: number;
  deltaToll: number;
  relief: number;
  /** 검산 가능한 조건을 전부 지켰는가 */
  honored: boolean;
  /** 카카오에 요청은 넘겼지만 응답으로 확인할 수 없는 조건 */
  unverified: AvoidTag[];
};

export type Frontier = {
  baseline: Candidate;
  /** 아무것도 안 골랐으면 받았을 길. 얼마나 줄었는지 견주는 기준이다. */
  plain?: Candidate;
  /** 시간 순으로 정렬된 선택지. 뒤로 갈수록 오래 걸리고 순하다. */
  choices: Choice[];
  /**
   * 주 화면에 먼저 보여줄 선택지. 0(가장 빠른 길)으로 두면 안 된다 —
   * 유턴을 피하겠다고 골랐는데 예습 화면이 그 유턴을 보여주게 된다.
   */
  primary: number;
  /** 생성했지만 지배당해 버려진 수 */
  dominated: number;
  /** 골랐지만 이 구간에 애초에 없는 조건들. 화면에서 "원래 없어요"로 알린다. */
  absent: AvoidTag[];
};

function optionPlans(tags: AvoidTag[]): Array<{ label: string; options: RouteOptions }> {
  const user = toRouteOptions(tags);
  // alternatives 응답의 첫 경로가 곧 RECOMMEND 결과다(실측 3/3). 따로 부르면 중복이다.
  const plans: Array<{ label: string; options: RouteOptions }> = [
    { label: '기본', options: { alternatives: true } },
    { label: '최단', options: { priority: 'DISTANCE' } },
  ];
  if (user.avoid?.length) {
    const ko = (av: Avoid[]) =>
      av.map((a) => Object.values(TAGS).find((t) => t.api === a)?.label ?? a).join('+');
    plans.push({ label: `${ko(user.avoid)} 회피`, options: user });
    // 하나씩 뺀 것도 만들어 어느 조건이 얼마를 치르는지 갈라 보이게 한다
    if (user.avoid.length > 1) {
      for (const a of user.avoid) plans.push({ label: `${ko([a])} 회피`, options: { avoid: [a] } });
    }
    plans.push({
      label: '최대한 회피',
      options: { avoid: ['motorway', 'uturn', 'toll', 'schoolzone'] },
    });
  } else {
    // 아무것도 안 골랐으면 목적은 예습이다. 폭을 넓히는 후보는 고속 회피 하나로 족하다.
    plans.push({ label: '고속 회피', options: { avoid: ['motorway'] } });
  }
  return plans;
}

/** 검산 불가한 조건(스쿨존)은 지켰다고 치지 않는다 — unverifiable 이 따로 보고한다. */
function honors(c: Candidate, tags: AvoidTag[]): boolean {
  return tags
    .filter((t) => TAGS[t].verifiable)
    .every((t) => {
      const spec = TAGS[t];
      if (spec.alley) return c.score.alleyMeters <= 300;
      return !(spec.types ?? []).some((ty) => (c.score.counts[ty] ?? 0) > 0);
    });
}

/**
 * 회피를 실제로 요청했으면서 응답으로는 확인할 수 없는 조건들.
 * 요청하지도 않은 후보에 "확인 불가"를 붙이면 틀린 말이 된다.
 */
function unverifiable(c: Candidate, tags: AvoidTag[]): AvoidTag[] {
  const requested = new Set(c.options.avoid ?? []);
  return tags.filter((t) => {
    const spec = TAGS[t];
    return !spec.verifiable && spec.api !== undefined && requested.has(spec.api);
  });
}

function occurs(c: Candidate, tag: AvoidTag): boolean {
  const spec = TAGS[tag];
  if (spec.alley) return c.score.alleyMeters > 300;
  return (spec.types ?? []).some((ty) => (c.score.counts[ty] ?? 0) > 0);
}

/**
 * 두 조건을 다 봐야 한다 — 보여주는 길에 없고, 회피를 안 건 기본 경로에도 없을 것.
 * 기본에 유턴이 있었는데 회피가 빼준 거라면 "없다"가 아니라 "피해줬다"이므로
 * 알리면 안 된다. 파레토에서 탈락한 후보는 화면에 없으니 상관없다.
 */
function absentTags(shown: Candidate[], base: Candidate | undefined, tags: AvoidTag[]): AvoidTag[] {
  return tags.filter((t) => {
    if (!TAGS[t].verifiable) return false; // 셀 수 없는 조건은 없다고 단정할 수 없다
    if (base && occurs(base, t)) return false;
    return shown.every((c) => !occurs(c, t));
  });
}

/** 그 조건이 이 후보에 몇 번 나오는가. 골목은 100m를 1회로 환산한다. */
function countOf(c: Candidate, tags: AvoidTag[]): number {
  return tags.reduce((total, t) => {
    const spec = TAGS[t];
    if (spec.alley) return total + Math.floor(c.score.alleyMeters / 100);
    return total + (spec.types ?? []).reduce((a, ty) => a + (c.score.counts[ty] ?? 0), 0);
  }, 0);
}

/**
 * 조건 없음 → 가장 빠른 길 (아무것도 안 하면 가게 될 길).
 * 조건 있음 → 지킨 것 중 가장 순한 것. 가장 빠른 것을 고르면 조건은 지켰지만
 *             다른 게 잔뜩 있는 길이 뜬다.
 * 전부 못 지킴 → 그 조건이 가장 적게 나오는 것.
 */
function primaryOf(choices: Choice[], tags: AvoidTag[]): number {
  if (tags.length === 0) return 0; // choices 는 시간 순이므로 0번이 가장 빠른 길

  const pick = (pool: number[], rank: (i: number) => number) =>
    pool.reduce((best, i) => (rank(i) < rank(best) ? i : best), pool[0]);

  const honored = choices.map((c, i) => (c.honored ? i : -1)).filter((i) => i >= 0);
  if (honored.length) return pick(honored, (i) => choices[i].candidate.score.total);

  const all = choices.map((_, i) => i);
  return pick(all, (i) => countOf(choices[i].candidate, tags));
}

/** 시간이 같거나 짧으면서 더 순한 후보가 있으면 지배당한 것이다. */
function paretoFilter(cs: Candidate[]): { keep: Candidate[]; dropped: number } {
  const keep = cs.filter(
    (c) => !cs.some((o) => o !== c && o.duration <= c.duration && o.score.total < c.score.total),
  );
  return { keep, dropped: cs.length - keep.length };
}

/** 거의 같은 길이 여러 이름으로 나온다 — 거리로 접는다. */
function dedupe(cs: Candidate[]): Candidate[] {
  const seen = new Map<number, Candidate>();
  for (const c of cs) {
    const k = Math.round(c.distance / 100);
    const prev = seen.get(k);
    if (!prev || c.score.total < prev.score.total) seen.set(k, c);
  }
  return [...seen.values()];
}

/** 선택지가 너무 많으면 고른다 — 양 끝은 남기고 사이를 시간 간격으로 벌린다. */
function thin(choices: Choice[], max: number): Choice[] {
  if (choices.length <= max) return choices;
  const out = [choices[0]];
  const step = (choices[choices.length - 1].deltaDuration - choices[0].deltaDuration) / (max - 1);
  for (const c of choices.slice(1, -1)) {
    if (c.deltaDuration - out[out.length - 1].deltaDuration >= step * 0.8) out.push(c);
  }
  out.push(choices[choices.length - 1]);
  return out.slice(0, max);
}

export async function buildFrontier(
  origin: Coord,
  destination: Coord,
  tags: AvoidTag[] = [],
  opts: { detours?: boolean; maxChoices?: number } = {},
): Promise<Frontier> {
  // 경유지 우회는 호출 12회에 수 초가 든다. 조건을 안 골랐으면 목적이 예습이라
  // 우회 후보가 필요 없다 — 고르는 순간 돌린다.
  const { detours = tags.length > 0, maxChoices = 5 } = opts;
  const scoreOptions = { emphasize: tags };

  const settled = await Promise.all(
    optionPlans(tags).map(async (p) => {
      try {
        return await fetchCandidates(p.label, origin, destination, p.options, scoreOptions);
      } catch (e) {
        console.error(`후보 ${p.label} 실패:`, e instanceof Error ? e.message : e);
        return [];
      }
    }),
  );
  const pool = settled.flat();
  if (pool.length === 0) throw new Error('후보를 하나도 받지 못했습니다.');

  // 옵션에 없는 조건(차로 변경·골목)은 경유지를 심어 돌리는 수밖에 없다
  if (detours) {
    // 둘 다에서 돌려본다. 하나만 하면 이미 순한 길만 다듬게 된다
    const fastest = pool.reduce((a, b) => (b.duration < a.duration ? b : a));
    const easiest = pool.reduce((a, b) => (b.score.total < a.score.total ? b : a));
    const seeds = fastest === easiest ? [fastest] : [fastest, easiest];
    const found = await Promise.all(
      seeds.map(async (seed) => {
        const target = pickTarget(seed, tags);
        if (!target) return [];
        const d = await detourAround(origin, destination, seed, target, scoreOptions);
        return d.candidates;
      }),
    );
    pool.push(...found.flat());
  }

  // "안 골랐으면 받았을 길" — alternatives 응답의 첫 경로
  const basePlain = pool.find((c) => c.label === '기본' || c.label === '기본 #1');
  const unique = dedupe(pool);
  const { keep, dropped } = paretoFilter(unique);
  keep.sort((a, b) => a.duration - b.duration);

  const baseline = keep[0];
  const toChoice = (c: Candidate): Choice => ({
    candidate: c,
    deltaDuration: c.duration - baseline.duration,
    deltaDistance: c.distance - baseline.distance,
    deltaToll: c.toll - baseline.toll,
    relief: ((baseline.score.total - c.score.total) / baseline.score.total) * 100,
    honored: honors(c, tags),
    unverified: unverifiable(c, tags),
  });

  const shown = thin(keep.map(toChoice), maxChoices);

  // 조건을 전부 지킨 길은 총점에서 밀려도 반드시 보여준다
  if (tags.length && !shown.some((c) => c.honored)) {
    const clean = unique.filter((c) => honors(c, tags));
    if (clean.length) {
      const best = clean.reduce((a, b) => (b.score.total < a.score.total ? b : a));
      shown.push({ ...toChoice(best), candidate: { ...best, label: `${best.label} (조건 충족)` } });
    } else {
      // 다 못 지키면 가장 적게 만나는 길을 보여주기로 했다. 총점에서 밀려 빠졌으면 되살린다
      const least = unique.reduce((a, b) => (countOf(b, tags) < countOf(a, tags) ? b : a));
      if (shown.every((c) => countOf(c.candidate, tags) > countOf(least, tags))) shown.push(toChoice(least));
    }
    shown.sort((a, b) => a.deltaDuration - b.deltaDuration);
  }

  return {
    baseline,
    plain: basePlain,
    choices: shown,
    dominated: dropped,
    absent: absentTags(shown.map((c) => c.candidate), basePlain, tags),
    primary: primaryOf(shown, tags),
  };
}
