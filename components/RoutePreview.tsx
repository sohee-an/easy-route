'use client';

import { ReturnLink } from './ReturnLink';
import { ShareButton } from './ShareButton';
import { atLabel, type Hazard } from '@/lib/hazard';
import { NO_REASON } from '@/lib/reasons';
import { topic } from '@/lib/korean';
import type { ChoiceView } from '@/lib/view';

const km = (m: number) => `${(m / 1000).toFixed(1)}km`;
const min = (s: number) => `${Math.round(s / 60)}분`;

/** 결과 화면의 주 콘텐츠 — 이 길에 뭐가 어디 있는지. */
export function RoutePreview({
  choice,
  hazards,
  expanded,
  onExpand,
  tagsSelected,
  shareTitle,
  returnHref,
}: {
  choice: ChoiceView;
  /** 지금 보여줄 지점. 전체는 choice.hazards */
  hazards: Hazard[];
  expanded: boolean;
  onExpand: (all: boolean) => void;
  tagsSelected: boolean;
  shareTitle: string;
  returnHref: string;
}) {
  const total = choice.hazards.length;
  const mainCount = choice.hazards.filter((h) => h.main).length;
  const extra = total - mainCount;
  const unverifiedLabels = choice.unverified.join(', ');
  const shareSummary = [
    `${min(choice.duration)} · ${km(choice.distance)}`,
    choice.reasons.length ? choice.reasons.map((r) => `${r.label} ${r.value}`).join(', ') : '큰 조작 없음',
  ].join(' · ');

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[14px] font-semibold text-sub">{choice.name}</span>
        {tagsSelected && choice.honored && (
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-semibold text-accent">
            맞춤형
          </span>
        )}
        {choice.gentlest && (
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-semibold text-accent">
            가장 순함
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span className="text-[36px] font-bold leading-none tracking-tight tabular-nums">{min(choice.duration)}</span>
        <span className="text-[15px] text-sub">
          {km(choice.distance)}
          {choice.toll > 0 && ` · 통행료 ${choice.toll.toLocaleString()}원`}
        </span>
        {choice.deltaDuration > 0 && (
          <span className="text-[13px] text-sub">가장 빠른 길보다 +{min(choice.deltaDuration)}</span>
        )}
      </div>

      <div>
        <h2 className="text-[17px] font-bold">이 길에 이런 게 있습니다</h2>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {choice.reasons.length === 0 ? (
            <span className="rounded-lg bg-tile px-2.5 py-1.5 text-[13px] text-sub">
              {NO_REASON}
            </span>
          ) : (
            choice.reasons.map((r) => (
              <span
                key={r.label}
                className="rounded-lg bg-tile px-2.5 py-1.5 text-[13px] text-sub"
              >
                {r.label} <span className="font-semibold tabular-nums text-ink">{r.value}</span>
              </span>
            ))
          )}
        </div>
      </div>

      {extra > 0 && (
        <p className="text-[14px] leading-relaxed text-sub">
          {expanded
            ? `조심할 곳 ${total}곳을 모두 보고 있습니다.`
            : `조심할 곳이 모두 ${total}곳입니다. 그중 어려운 ${mainCount}곳을 먼저 보여드립니다.`}
        </p>
      )}

      {hazards.length > 0 && (
        <p className="rounded-xl bg-accent-soft px-3.5 py-3 text-[14px] leading-relaxed">
          <strong className="font-semibold">길을 놓쳐도 괜찮습니다.</strong> 급하게 끼어들지 말고 그대로 가세요. 내비가 새 길을
          알려줍니다.
        </p>
      )}

      {hazards.length > 0 && (
        <ol className="relative pt-1">
          <li className="relative flex gap-3.5 pb-5">
            <Rail />
            <Dot />
            <span className="text-[14px] font-medium text-sub">출발</span>
          </li>
          {hazards.map((h, i) => (
            <li
              key={`${h.atMeters},${h.label}`}
              className="rise relative flex gap-3.5 pb-5"
              style={{ '--i': i } as React.CSSProperties}
            >
              <Rail />
              <span
                className={[
                  'relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-bg',
                  h.tight ? 'bg-danger' : 'bg-caution',
                ].join(' ')}
              >
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[16px] font-semibold">{h.label}</span>
                  <span className="shrink-0 text-[13px] tabular-nums text-sub">{atLabel(h.atMeters)}</span>
                </span>
                {h.toward && <span className="mt-0.5 block text-[14px] font-medium leading-relaxed">{h.toward}</span>}
                <span className={`mt-0.5 block text-[14px] leading-relaxed ${h.tight ? 'font-medium text-danger' : 'text-sub'}`}>
                  {h.room}
                </span>
                {h.how.text && hazards.findIndex((o) => o.how.kind === h.how.kind) === i && (
                  <span className="mt-2 block rounded-xl bg-tile px-3.5 py-3 text-[14px] leading-relaxed">{h.how.text}</span>
                )}
              </span>
            </li>
          ))}
          <li className="relative flex gap-3.5">
            <Dot />
            <span className="text-[14px] font-medium text-sub">도착</span>
          </li>
        </ol>
      )}

      {extra > 0 && (
        <button
          type="button"
          onClick={() => onExpand(!expanded)}
          aria-expanded={expanded}
          className="w-full rounded-xl border border-line py-3 text-[15px] font-medium transition duration-200 hover:border-accent active:scale-[0.98]"
        >
          {expanded ? '어려운 곳만 보기' : `나머지 ${extra}곳 더 보기`}
        </button>
      )}

      {choice.unverified.length > 0 && (
        <p className="text-[12px] leading-relaxed text-sub">
          {unverifiedLabels}
          {topic(unverifiedLabels)} 회피를 요청했지만, 카카오 응답으로는 실제로 피했는지 확인할 수 없습니다.
        </p>
      )}

      <div className="flex gap-2">
        <a
          href={choice.app}
          className="flex-1 rounded-xl bg-accent py-3.5 text-center text-[16px] font-semibold text-on-accent transition duration-200 hover:bg-accent-hover active:scale-[0.98]"
        >
          카카오맵 앱으로 안내
        </a>
        <a
          href={choice.web}
          target="_blank"
          rel="noreferrer"
          className="rounded-xl bg-tile px-4 py-3.5 text-center text-[15px] font-medium transition duration-200 hover:bg-line active:scale-[0.98]"
        >
          웹으로 보기
        </a>
      </div>
      {choice.waypointCount > 0 && (
        <p className="text-[13px] text-sub">
          카카오맵도 이 길로 안내하도록 경유지 {choice.waypointCount}곳을 함께 보냅니다.
        </p>
      )}

      <div className="grid grid-cols-2 items-start gap-2">
        <ReturnLink href={returnHref} />
        <ShareButton title={shareTitle} summary={shareSummary} />
      </div>
    </section>
  );
}

/** 다음 지점까지 이어지는 길 */
function Rail() {
  return <span aria-hidden className="absolute bottom-0 left-[10px] top-3 w-1 bg-line" />;
}

function Dot() {
  return <span aria-hidden className="relative mx-1 mt-0.5 h-4 w-4 shrink-0 rounded-full border-4 border-accent bg-bg" />;
}
