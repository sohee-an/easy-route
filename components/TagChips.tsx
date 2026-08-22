'use client';

import { MVP_TAGS, TAGS } from '@/lib/prefs';
import type { AvoidTag } from '@/lib/types';

type Props = {
  selected: AvoidTag[];
  onToggle: (t: AvoidTag) => void;
  compact?: boolean;
};

/**
 * 피하고 싶은 것 고르기.
 *
 * 미리 여러 개 물으면 사용자가 설정을 하지 않는다(6.3절). 그래서 한 줄로 늘어놓고
 * 안 골라도 바로 넘어갈 수 있게 둔다 — 고르지 않으면 조건 없이 후보를 비교한다.
 */
export function TagChips({ selected, onToggle, compact }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {MVP_TAGS.map((tag) => {
        const on = selected.includes(tag);
        return (
          <button
            key={tag}
            type="button"
            onClick={() => onToggle(tag)}
            aria-pressed={on}
            aria-label={`${TAGS[tag].label} — ${TAGS[tag].hint}`}
            className={[
              'rounded-full border text-left transition-colors',
              compact ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-2.5 text-sm',
              on
                ? 'border-neutral-900 bg-neutral-900 font-medium text-white dark:border-white dark:bg-white dark:text-neutral-900'
                : 'border-neutral-200 text-neutral-600 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300',
            ].join(' ')}
          >
            <span className={compact ? '' : 'block font-medium'}>{TAGS[tag].label}</span>
            {!compact && (
              <span
                className={[
                  'mt-0.5 block text-[11px] leading-tight',
                  on ? 'text-neutral-300 dark:text-neutral-600' : 'text-neutral-400',
                ].join(' ')}
              >
                {TAGS[tag].hint}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
