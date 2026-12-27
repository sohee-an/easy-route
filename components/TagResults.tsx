import { describe, type TagResult } from '@/lib/tagResult';

/** 골랐는데 아무 말이 없으면 무시당했다고 느낀다. 고른 것마다 어떻게 됐는지 답한다. */
export function TagResults({ results }: { results: TagResult[] }) {
  if (results.length === 0) return null;
  const left = results.some((r) => r.after > 0);
  return (
    <section className="rounded-2xl bg-paper p-5">
      <h2 className="text-[17px] font-bold">내가 어려워하는 것</h2>
      <dl className="mt-3 space-y-2">
        {results.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-3 text-[15px]">
            <dt className="text-sub">{r.label}</dt>
            <dd className={`font-semibold tabular-nums ${r.after === 0 ? 'text-accent' : ''}`}>{describe(r)}</dd>
          </div>
        ))}
      </dl>
      {left && (
        <p className="mt-3 text-[13px] leading-relaxed text-sub">
          남은 것은 아래에서 어디에 있는지 미리 확인하세요. 그냥 갔을 때와 비교한 숫자입니다.
        </p>
      )}
    </section>
  );
}
