'use client';

import { Check } from '@phosphor-icons/react/dist/ssr';
import { MVP_TAGS, TAGS } from '@/lib/prefs';
import type { AvoidTag } from '@/lib/types';

/**
 * 피하고 싶은 것 고르기.
 *
 * 미리 여러 개 물으면 사용자가 설정을 하지 않는다(6.3절). 안 골라도 바로 넘어갈 수
 * 있게 둔다. 고르지 않으면 조건 없이 후보를 비교한다.
 */
export function TagChips({ selected, onToggle }: { selected: AvoidTag[]; onToggle: (t: AvoidTag) => void }) {
  return (
    <div className="grid auto-rows-fr grid-cols-2 gap-2">
      {MVP_TAGS.map((tag) => {
        const on = selected.includes(tag);
        return (
          <button
            key={tag}
            type="button"
            onClick={() => onToggle(tag)}
            aria-pressed={on}
            className={[
              'flex min-h-[72px] flex-col justify-center rounded-xl border px-3.5 py-2.5 text-left transition duration-200 active:scale-[0.98]',
              on ? 'border-accent bg-accent-soft' : 'border-line hover:border-accent',
            ].join(' ')}
          >
            <span className="flex w-full items-center justify-between text-[15px] font-semibold">
              {TAGS[tag].label}
              <Check
                size={16}
                weight="bold"
                aria-hidden
                className={`text-accent transition duration-200 ${on ? 'opacity-100' : 'scale-50 opacity-0'}`}
              />
            </span>
            <span className="mt-0.5 text-[12px] leading-snug text-sub">{TAGS[tag].hint}</span>
          </button>
        );
      })}
    </div>
  );
}
