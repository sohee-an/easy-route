'use client';

import { ShareButton } from './ShareButton';
import { atLabel } from '@/lib/hazard';
import { NO_REASON } from '@/lib/reasons';
import { topic } from '@/lib/korean';
import type { ChoiceView } from '@/lib/view';

const km = (m: number) => `${(m / 1000).toFixed(1)}km`;
const min = (s: number) => `${Math.round(s / 60)}분`;

/** 결과 화면의 주 콘텐츠 — 이 길에 뭐가 어디 있는지. */
export function RoutePreview({
  choice,
  tagsSelected,
  shareTitle,
}: {
  choice: ChoiceView;
  tagsSelected: boolean;
  shareTitle: string;
}) {
  const unverifiedLabels = choice.unverified.join(', ');
  const shareSummary = [
    `${min(choice.duration)} · ${km(choice.distance)}`,
    choice.reasons.length ? choice.reasons.map((r) => `${r.label} ${r.value}`).join(', ') : '큰 조작 없음',
  ].join(' · ');

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[14px] font-semibold text-neutral-500">{choice.name}</span>
        {tagsSelected && choice.honored && (
          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            맞춤형
          </span>
        )}
        {choice.gentlest && (
          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            가장 순함
          </span>
        )}
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-[26px] font-semibold tabular-nums">{min(choice.duration)}</span>
        <span className="text-[14px] text-neutral-500">
          {km(choice.distance)}
          {choice.toll > 0 && ` · 통행료 ${choice.toll.toLocaleString()}원`}
        </span>
        {choice.deltaDuration > 0 && (
          <span className="text-[13px] text-neutral-400">가장 빠른 길보다 +{min(choice.deltaDuration)}</span>
        )}
      </div>

      <div>
        <h2 className="text-[15px] font-semibold">이 길에 이런 게 있습니다</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {choice.reasons.length === 0 ? (
            <span className="rounded-md bg-neutral-100 px-2 py-1 text-[12px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
              {NO_REASON}
            </span>
          ) : (
            choice.reasons.map((r) => (
              <span
                key={r.label}
                className="rounded-md bg-neutral-100 px-2 py-1 text-[12px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"
              >
                {r.label} <span className="font-semibold tabular-nums">{r.value}</span>
              </span>
            ))
          )}
        </div>
      </div>

      {choice.hazards.length > 0 && (
        <ol className="space-y-2.5 rounded-2xl border border-neutral-200 p-4 dark:border-neutral-700">
          {choice.hazards.map((h, i) => (
            <li key={`${h.x},${h.y}`} className="flex gap-2.5 text-[13px]">
              <span
                className={[
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white',
                  h.tight ? 'bg-red-500' : 'bg-amber-500',
                ].join(' ')}
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="font-medium">{h.label}</span>
                <span className="text-neutral-500"> · {atLabel(h.atMeters)}</span>
                {h.tight && (
                  <span className="ml-1 text-red-600 dark:text-red-400">직전 안내에서 {h.gapMeters}m</span>
                )}
                {h.advice && (
                  <span className="block text-[12px] leading-relaxed text-neutral-500">{h.advice}</span>
                )}
              </span>
            </li>
          ))}
        </ol>
      )}

      {choice.unverified.length > 0 && (
        <p className="text-[12px] leading-relaxed text-neutral-500">
          {unverifiedLabels}
          {topic(unverifiedLabels)} 회피를 요청했지만, 카카오 응답으로는 실제로 피했는지 확인할 수 없습니다.
        </p>
      )}

      <div className="flex gap-2">
        <a
          href={choice.app}
          className="flex-1 rounded-xl bg-neutral-900 py-3 text-center text-[15px] font-semibold text-white dark:bg-white dark:text-neutral-900"
        >
          카카오맵 앱으로 안내
        </a>
        <a
          href={choice.web}
          target="_blank"
          rel="noreferrer"
          className="rounded-xl border border-neutral-200 px-4 py-3 text-center text-[15px] text-neutral-600 dark:border-neutral-700 dark:text-neutral-300"
        >
          웹으로 보기
        </a>
      </div>
      {choice.waypointCount > 0 && (
        <p className="text-[11px] text-neutral-400">
          이 길로 묶어두려고 경유지 {choice.waypointCount}곳을 심어 보냅니다.
        </p>
      )}

      <ShareButton title={shareTitle} summary={shareSummary} />
    </section>
  );
}
