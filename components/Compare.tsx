'use client';

import type { ChoiceView } from '@/lib/view';

const km = (m: number) => `${(m / 1000).toFixed(1)}km`;
const min = (s: number) => `${Math.round(s / 60)}분`;

/**
 * 지금 보는 것까지 한 표에 넣는다. 난이도는 막대로 보여준다 —
 * 67.2 같은 숫자는 사용자에게 의미가 없지만 막대 길이는 바로 읽힌다.
 */
export function Compare({
  choices,
  selected,
  onSelect,
  tagsSelected,
}: {
  choices: ChoiceView[];
  selected: number;
  onSelect: (i: number) => void;
  tagsSelected: boolean;
}) {
  if (choices.length <= 1) return null;
  const worst = Math.max(...choices.map((c) => c.score), 1);

  return (
    <section className="space-y-3">
      <h2 className="text-[17px] font-bold">길 비교</h2>

      <ul className="space-y-1.5">
        {choices.map((c, i) => {
          const here = i === selected;
          return (
            <li key={c.key}>
              <button
                type="button"
                onClick={onSelect.bind(null, i)}
                aria-current={here}
                className={[
                  'w-full rounded-xl border bg-paper px-4 py-3.5 text-left transition duration-200 active:scale-[0.99]',
                  here
                    ? 'border-accent'
                    : 'border-transparent hover:border-line',
                ].join(' ')}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[15px] font-semibold">{c.name}</span>
                  {tagsSelected && c.honored && (
                    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-semibold text-accent">
                      맞춤형
                    </span>
                  )}
                  {c.gentlest && (
                    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-semibold text-accent">
                      가장 순함
                    </span>
                  )}
                  {here && <span className="ml-auto text-[13px] text-sub">보는 중</span>}
                </div>

                <div className="mt-1.5 flex items-center gap-2">
                  <span className="w-[172px] shrink-0 whitespace-nowrap text-[13px] tabular-nums text-sub">
                    {km(c.distance)} · {min(c.duration)} · 주의 {c.hazards.length}곳
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                    <span
                      className={[
                        'block h-full rounded-full',
                        c.gentlest ? 'bg-accent' : 'bg-sub',
                      ].join(' ')}
                      style={{ width: `${Math.max(4, (c.score / worst) * 100)}%` }}
                    />
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-[13px] text-sub">막대가 짧을수록 초보에게 순한 길입니다.</p>
    </section>
  );
}
