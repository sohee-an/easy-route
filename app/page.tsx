import type { Metadata } from 'next';
import Link from 'next/link';
import { Disclaimer } from '@/components/Disclaimer';
import { JsonLd } from '@/components/JsonLd';
import { RoadLinks } from '@/components/RoadLinks';
import { SearchForm } from '@/components/SearchForm';
import { ROAD_GROUPS, ROADS } from '@/lib/roads';
import { siteUrl } from '@/lib/site';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: { siteName: '쉬운 길', type: 'website', locale: 'ko_KR', url: '/' },
};

/** 공유 링크로 처음 들어온 사람이 3초 안에 알아야 할 것. */
const POINTS = [
  {
    title: '어디에 있는지까지',
    body: '유턴이 몇 번인지가 아니라, 출발하고 몇 km 지점인지 알려드립니다.',
  },
  {
    title: '여유가 짧은 곳은 따로',
    body: '차로를 옮길 틈이 거의 없는 곳은 빨간색으로 표시합니다.',
  },
  {
    title: '걸리면 다른 길로',
    body: '부담되는 걸 덜 만나는 길을 찾아 시간 차이와 함께 보여드립니다.',
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 pb-12 pt-4 md:max-w-5xl md:px-8 md:pt-12">
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_340px] md:items-start md:gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16">
        <div className="md:pt-6">
          <h1 className="text-[30px] font-bold leading-[1.3] tracking-tight md:text-[28px] lg:text-[42px] md:leading-[1.25]">
            처음 가는 길,
            <br />
            어디가 어려운지 먼저 보세요
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-sub md:mt-5 md:text-[18px]">
            합류, 유턴, 차로 변경이 어디쯤 나오는지 출발 전에 알려드립니다.
          </p>
          <Points className="mt-12 hidden md:block" />
        </div>

        <div className="mt-7 md:mt-0">
          <SearchForm />
        </div>
      </div>

      {/* 좁은 화면에서는 폼이 먼저 보여야 하므로 설명을 아래로 내린다 */}
      <Points className="mt-12 md:hidden" />

      <div className="mt-14 space-y-10 md:mt-24 md:space-y-12">
        {ROAD_GROUPS.slice(0, 2).map((g) => (
          <RoadLinks key={g.title} title={g.title} roads={g.roads} />
        ))}
        <Link
          href="/road"
          className="flex min-h-12 items-center justify-center rounded-xl bg-tile px-5 text-[16px] font-semibold transition duration-200 hover:bg-accent-soft active:scale-[0.98] sm:inline-flex"
        >
          전국 {ROADS.length}개 길 모두 보기
        </Link>
      </div>

      <JsonLd data={{ '@type': 'WebSite', name: '쉬운 길', url: siteUrl(), inLanguage: 'ko' }} />
      <Disclaimer />
    </main>
  );
}

function Points({ className }: { className: string }) {
  return (
    <ul className={`space-y-6 ${className}`}>
      {POINTS.map((p) => (
        <li key={p.title} className="max-w-md">
          <h2 className="text-[16px] font-semibold">{p.title}</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-sub">{p.body}</p>
        </li>
      ))}
    </ul>
  );
}
