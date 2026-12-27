import { linksFor } from './deeplink';
import { hazardsOf, type Hazard } from './hazard';
import { pathOf, type Path } from './path';
import { MVP_TAGS, TAGS } from './prefs';
import { reasonsOf, type Reason } from './reasons';
import { tagResultsOf, type TagResult } from './tagResult';
import type { Choice } from './frontier';
import type { AvoidTag, Candidate, Coord } from './types';

/**
 * 클라이언트로 넘기는 최소한의 모양. Candidate 를 그대로 넘기면
 * guides·roads 때문에 경로 하나에 수백 KB가 된다.
 */
export type ChoiceView = {
  key: string;
  label: string;
  name: string;
  honored: boolean;
  score: number;
  distance: number;
  duration: number;
  toll: number;
  deltaDuration: number;
  relief: number;
  reasons: Reason[];
  unverified: string[];
  gentlest: boolean;
  hazards: Hazard[];
  tagResults: TagResult[];
  /** 이 경로에 실제로 나타나는 조건들 — 피할 게 있어야 피하라고 권한다 */
  present: AvoidTag[];
  path: Path;
  app: string;
  web: string;
  waypointCount: number;
};

/** 내부 라벨(`고속 회피`, `우회 왼900m`)을 화면에 쓸 이름으로 바꾼다. */
function displayName(label: string): string {
  const base = label.replace(/\s*\(조건 충족\)$/, '').replace(/\s*#\d+$/, '');
  if (base.startsWith('우회')) return '우회한 길';
  if (base === '기본') return label.endsWith('#1') || base === label ? '기본 경로' : '대안 경로';
  if (base === '최단') return '최단거리';
  if (base === '대안') return '대안 경로';
  if (base === '최대한 회피') return '최대한 피한 길';
  if (base === '고속 회피') return '고속도로 안 타는 길';
  const m = base.match(/^(.+) 회피$/);
  if (m) return `${m[1]} 없는 길`;
  return base;
}

/** 없는 조건을 피하라고 권하면 눌러도 아무 일이 안 일어난다. */
function presentTags(c: Candidate): AvoidTag[] {
  return MVP_TAGS.filter((t) => {
    const spec = TAGS[t];
    if (spec.alley) return c.score.alleyMeters > 300;
    return (spec.types ?? []).some((ty) => (c.score.counts[ty] ?? 0) > 0);
  });
}

export function toView(
  choice: Choice,
  origin: Coord,
  destination: Coord,
  gentlest: boolean,
  plain: Candidate | undefined,
  tags: AvoidTag[],
): ChoiceView {
  const c = choice.candidate;
  const links = linksFor(origin, destination, c);
  return {
    key: c.label,
    label: c.label,
    name: displayName(c.label),
    honored: choice.honored,
    score: c.score.total,
    distance: c.distance,
    duration: c.duration,
    toll: c.toll,
    deltaDuration: choice.deltaDuration,
    relief: choice.relief,
    reasons: reasonsOf(c.score),
    unverified: choice.unverified.map((t) => TAGS[t].label),
    gentlest,
    hazards: hazardsOf(c.score),
    tagResults: tagResultsOf(c.score, plain?.score, tags),
    present: presentTags(c),
    path: pathOf(c),
    app: links.app,
    web: links.web,
    waypointCount: links.waypoints.length,
  };
}
