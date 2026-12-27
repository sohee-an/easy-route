import { TAGS } from './prefs';
import type { AvoidTag, ScoreResult } from './types';

/** 고른 조건이 그냥 갔을 때보다 얼마나 줄었는지. 못 줄였으면 못 줄였다고 보여준다. */
export type TagResult = { label: string; before: number | null; after: number; unit: '회' | 'm' };

export function amountOf(score: ScoreResult, tag: AvoidTag): number {
  const spec = TAGS[tag];
  if (spec.alley) return score.alleyMeters;
  return (spec.types ?? []).reduce((n, type) => n + (score.counts[type] ?? 0), 0);
}

export function tagResultsOf(score: ScoreResult, plain: ScoreResult | undefined, tags: AvoidTag[]): TagResult[] {
  return tags
    .filter((t) => TAGS[t].verifiable) // 셀 수 없는 조건은 줄었다고 말할 수 없다
    .map((t) => ({
      label: TAGS[t].label,
      before: plain ? amountOf(plain, t) : null,
      after: amountOf(score, t),
      unit: TAGS[t].alley ? 'm' : '회',
    }));
}

export function describe({ before, after, unit }: TagResult): string {
  if (after === 0) return before === 0 ? '원래 없어요' : '피했어요';
  if (before === null || before === after) return `${after}${unit}`;
  return `${before}${unit} → ${after}${unit}`;
}
