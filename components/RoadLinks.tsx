import Link from 'next/link';
import type { Road } from '@/lib/roads';

export function RoadLinks({ title, roads }: { title: string; roads: Road[] }) {
  return (
    <section>
      <h2 className="text-[19px] font-bold tracking-tight md:text-[22px]">{title}</h2>
      {/* 화면에 보이는 것만으로 전부 미리 불러오면 카카오 호출이 길 수만큼 늘어난다 */}
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {roads.map((r) => (
          <li key={r.slug}>
            <Link
              href={`/road/${r.slug}`}
              prefetch={false}
              className="block h-full rounded-xl bg-paper px-4 py-3 text-[15px] transition duration-200 hover:bg-accent-soft active:scale-[0.98]"
            >
              <span className="text-sub">{r.from}에서</span>
              <span className="mt-0.5 block font-semibold">{r.to}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
