import Link from 'next/link';
import type { Road } from '@/lib/roads';

export function RoadLinks({ title, roads }: { title: string; roads: Road[] }) {
  return (
    <section>
      <h2 className="text-[15px] font-semibold md:text-[17px]">{title}</h2>
      {/* 화면에 보이는 것만으로 전부 미리 불러오면 카카오 호출이 길 수만큼 늘어난다 */}
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {roads.map((r) => (
          <li key={r.slug}>
            <Link
              href={`/road/${r.slug}`}
              prefetch={false}
              className="flex min-h-12 items-center rounded-xl border border-neutral-200 px-4 py-2.5 text-[14px] font-medium transition-colors hover:border-neutral-400 dark:border-neutral-700"
            >
              <span>
                {r.from} <span className="text-neutral-400">→</span> {r.to}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
