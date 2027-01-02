import type { Metadata } from 'next';
import { Disclaimer } from '@/components/Disclaimer';
import { RoadLinks } from '@/components/RoadLinks';
import { ROAD_GROUPS } from '@/lib/roads';

const title = '초보운전자가 미리 보면 좋은 길 모음 | 쉬운 길';
const description =
  '인천공항, 에버랜드, 해운대, 제주까지 초보운전자가 자주 가는 길을 지역별로 모았습니다. 합류, 유턴, 차로 변경이 어디에 있는지 출발 전에 확인하세요.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/road' },
  openGraph: { title, description, type: 'website', url: '/road', siteName: '쉬운 길', locale: 'ko_KR', images: '/opengraph-image.png' },
};

export default function RoadsPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 pb-12 pt-4 md:max-w-5xl md:px-8 md:pt-12">
      <h1 className="text-[28px] font-bold leading-[1.3] tracking-tight md:text-[34px]">
        초보운전자가 미리 보면 좋은 길
      </h1>
      <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-sub">
        가려는 길을 누르면 합류, 유턴, 차로 변경이 몇 km 지점에 있는지 보여드립니다.
      </p>
      <div className="mt-10 space-y-10 md:space-y-12">
        {ROAD_GROUPS.map((g) => (
          <RoadLinks key={g.title} title={g.title} roads={g.roads} />
        ))}
      </div>
      <Disclaimer compact />
    </main>
  );
}
