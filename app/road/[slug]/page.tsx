import { Suspense } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Choices, Failure } from '@/components/Choices';
import { Disclaimer } from '@/components/Disclaimer';
import { JsonLd } from '@/components/JsonLd';
import { RoadFeedback } from '@/components/RoadFeedback';
import { RoadLinks } from '@/components/RoadLinks';
import { feedbackEnabled } from '@/lib/feedback';
import { buildFrontier } from '@/lib/frontier';
import { geocode } from '@/lib/kakao';
import type { Search } from '@/lib/query';
import { findRoad, relatedRoads, type Road } from '@/lib/roads';
import { siteUrl } from '@/lib/site';

// 카카오 응답은 저장하지 않는다. 열 때마다 새로 받는다.
export const dynamic = 'force-dynamic';

/** 사람들이 실제로 치는 말("인천공항 가는 길", "초보운전")이 제목에 들어가게 한다. */
const titleOf = (r: Road) => `${r.from}에서 ${r.to} 가는 길, 초보운전 주의할 곳`;

/** 자바스크립트를 실행하지 않는 검색 로봇. 사람과 같은 내용을 한 번에 받게 한다. */
const CRAWLER = /yeti|googlebot|google-inspectiontool|bingbot|daum/i;

export async function generateMetadata(props: PageProps<'/road/[slug]'>): Promise<Metadata> {
  const road = findRoad((await props.params).slug);
  if (!road) return {};
  const title = titleOf(road);
  const description = `초보운전자가 ${road.from}에서 ${road.to}까지 갈 때 고속도로 합류, 유턴, 차로 변경이 몇 km 지점에 있는지 지도와 함께 미리 확인하세요. 돌아오는 길도 볼 수 있습니다.`;
  const path = `/road/${road.slug}`;
  return {
    title: `${title} | 쉬운 길`,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, type: 'website', url: path, siteName: '쉬운 길', locale: 'ko_KR', images: '/opengraph-image.png' },
  };
}

export default async function RoadPage(props: PageProps<'/road/[slug]'>) {
  const road = findRoad((await props.params).slug);
  if (!road) notFound();
  const crawler = CRAWLER.test((await headers()).get('user-agent') ?? '');

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 pb-12 pt-2 md:max-w-5xl md:px-8">
      <header className="mb-6">
        <Link href="/" className="text-[14px] text-sub hover:underline">
          ← 다른 길 찾기
        </Link>
        <h1 className="mt-2 text-[24px] font-bold leading-snug tracking-tight md:text-[32px]">
          {titleOf(road)}
        </h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-sub md:text-[15px]">
          지금 교통 상황으로 계산한 길입니다. 시간과 경로는 출발할 때 달라질 수 있습니다.
        </p>
      </header>

      {crawler ? (
        await LiveRoute({ road })
      ) : (
        <Suspense fallback={<Loading />}>
          <LiveRoute road={road} />
        </Suspense>
      )}

      <div className="mt-10 space-y-10">
        {feedbackEnabled() && <RoadFeedback road={road.slug} />}
        <RoadLinks title="다른 길도 미리 보기" roads={relatedRoads(road)} />
      </div>

      <JsonLd
        data={{
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: '쉬운 길', item: siteUrl() },
            { '@type': 'ListItem', position: 2, name: titleOf(road) },
          ],
        }}
      />
      <Disclaimer compact />
    </main>
  );
}

async function LiveRoute({ road }: { road: Road }) {
  const result = await load(road);
  return result.ok ? <Choices search={result.search} frontier={result.frontier} /> : <Failure message="" />;
}

async function load(road: Road) {
  try {
    const [from, to] = await Promise.all([geocode(road.fromQuery), geocode(road.toQuery)]);
    const search: Search = {
      origin: { x: from.x, y: from.y },
      destination: { x: to.x, y: to.y },
      originName: road.from,
      destinationName: road.to,
      tags: [],
    };
    return { ok: true as const, search, frontier: await buildFrontier(search.origin, search.destination) };
  } catch (e) {
    console.error(`길 페이지 ${road.slug}:`, e);
    return { ok: false as const };
  }
}

function Loading() {
  return (
    <div className="md:grid md:grid-cols-[minmax(0,1fr)_380px] md:gap-8" role="status">
      <div className="h-64 animate-pulse rounded-2xl bg-tile md:h-[62vh]" />
      <p className="mt-4 text-[14px] text-sub md:mt-0">이 길에 뭐가 있는지 보고 있습니다…</p>
    </div>
  );
}
