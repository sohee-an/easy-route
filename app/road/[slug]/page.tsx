import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Choices, Failure } from '@/components/Choices';
import { Disclaimer } from '@/components/Disclaimer';
import { RoadFeedback } from '@/components/RoadFeedback';
import { RoadLinks } from '@/components/RoadLinks';
import { feedbackEnabled } from '@/lib/feedback';
import { buildFrontier } from '@/lib/frontier';
import { geocode } from '@/lib/kakao';
import type { Search } from '@/lib/query';
import { findRoad, relatedRoads, type Road } from '@/lib/roads';

// 카카오 응답은 저장하지 않는다. 열 때마다 새로 받는다.
export const dynamic = 'force-dynamic';

export async function generateMetadata(props: PageProps<'/road/[slug]'>): Promise<Metadata> {
  const road = findRoad((await props.params).slug);
  if (!road) return {};
  const title = `${road.from}에서 ${road.to} 운전, 초보가 조심할 곳`;
  const description = `${road.from}에서 ${road.to}까지 차로 가기 전에 합류, 유턴, 차로 변경이 어디에 있는지 미리 확인하세요.`;
  const path = `/road/${road.slug}`;
  return {
    title: `${title} | 쉬운 길`,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, type: 'website', url: path },
  };
}

export default async function RoadPage(props: PageProps<'/road/[slug]'>) {
  const road = findRoad((await props.params).slug);
  if (!road) notFound();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-8 md:max-w-5xl md:px-8">
      <header className="mb-6">
        <Link href="/" className="text-[13px] text-neutral-500 hover:underline">
          ← 다른 길 찾기
        </Link>
        <h1 className="mt-2 text-[22px] font-semibold leading-snug md:text-[30px]">
          {road.from}에서 {road.to} 운전, 초보가 조심할 곳
        </h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-neutral-500 md:text-[15px]">
          지금 교통 상황으로 계산한 길입니다. 시간과 경로는 출발할 때 달라질 수 있습니다.
        </p>
      </header>

      <Suspense fallback={<Loading />}>
        <LiveRoute road={road} />
      </Suspense>

      <div className="mt-10 space-y-10">
        {feedbackEnabled() && <RoadFeedback road={road.slug} />}
        <RoadLinks title="다른 길도 미리 보기" roads={relatedRoads(road)} />
      </div>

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
      <div className="h-64 animate-pulse rounded-2xl bg-neutral-100 md:h-[62vh] dark:bg-neutral-800" />
      <p className="mt-4 text-[14px] text-neutral-500 md:mt-0">이 길에 뭐가 있는지 보고 있습니다…</p>
    </div>
  );
}
