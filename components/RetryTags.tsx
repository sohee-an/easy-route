'use client';

import { useRouter } from 'next/navigation';
import { MVP_TAGS, TAGS } from '@/lib/prefs';
import { withTagToggled, type Search } from '@/lib/query';
import type { AvoidTag } from '@/lib/types';

/**
 * 이 경로에 실제로 있는 조건만 보여준다 — 없는 걸 권하면 눌러도 아무 일이 안 일어난다.
 * 이미 고른 조건은 해제할 수 있어야 하므로 없어도 남긴다.
 */
export function RetryTags({ search, present }: { search: Search; present: AvoidTag[] }) {
  const router = useRouter();
  const shown = MVP_TAGS.filter((t) => present.includes(t) || search.tags.includes(t));
  if (shown.length === 0) return null;

  return (
    <section>
      <h2 className="text-[15px] font-semibold">이 중에 걸리는 게 있나요?</h2>
      <p className="mb-2.5 mt-0.5 text-[13px] text-neutral-500">누르면 그걸 피한 길로 다시 찾습니다.</p>
      <div className="flex flex-wrap gap-2">
        {shown.map((tag) => {
          const on = search.tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => router.push(withTagToggled(search, tag))}
              aria-pressed={on}
              aria-label={`${TAGS[tag].label} — ${TAGS[tag].hint}`}
              className={[
                'rounded-full border px-3 py-1.5 text-[13px] transition-colors',
                on
                  ? 'border-neutral-900 bg-neutral-900 font-medium text-white dark:border-white dark:bg-white dark:text-neutral-900'
                  : 'border-neutral-200 text-neutral-600 hover:border-neutral-400 dark:border-neutral-700 dark:text-neutral-300',
              ].join(' ')}
            >
              {on ? `${TAGS[tag].label} 해제` : `${TAGS[tag].label} 빼기`}
            </button>
          );
        })}
      </div>
    </section>
  );
}
