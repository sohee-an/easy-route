import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Choices, Failure } from '@/components/Choices';
import { Disclaimer } from '@/components/Disclaimer';
import { buildFrontier, type Frontier } from '@/lib/frontier';
import { parseSearch, type Search } from '@/lib/query';
import { reasonsOf } from '@/lib/reasons';

type Outcome = { ok: true; frontier: Frontier } | { ok: false; message: string };

/**
 * generateMetadata 와 본문이 같은 결과를 쓰는데, 묶지 않으면 후보 생성이 두 번 돌아
 * 카카오 호출이 30회를 넘는다. 인자를 원시값으로 받아야 같은 호출로 인식된다.
 */
const load = cache(async (o: string, d: string, t: string): Promise<Outcome> => {
  const search = parseSearch({ o, d, t });
  if (!search) return { ok: false, message: '좌표가 올바르지 않습니다.' };
  try {
    return { ok: true, frontier: await buildFrontier(search.origin, search.destination, search.tags) };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : '알 수 없는 오류' };
  }
});

const keyOf = (s: Search) =>
  [`${s.origin.x},${s.origin.y}`, `${s.destination.x},${s.destination.y}`, s.tags.join(',')] as const;

/** 링크 미리보기. 모든 링크가 같은 제목이면 누를 이유가 없다. */
export async function generateMetadata(props: PageProps<'/result'>): Promise<Metadata> {
  const search = parseSearch(await props.searchParams);
  if (!search) return { title: '쉬운 길' };

  const title = `${search.originName} → ${search.destinationName}`;
  const outcome = await load(...keyOf(search));

  let description = '이 길에 뭐가 있는지 미리 확인하세요.';
  if (outcome.ok) {
    const c = outcome.frontier.choices[outcome.frontier.primary].candidate;
    const parts = reasonsOf(c.score).map((r) => `${r.label} ${r.value}`);
    description =
      `${Math.round(c.duration / 60)}분 · ${(c.distance / 1000).toFixed(1)}km · ` +
      (parts.length ? parts.join(', ') : '큰 조작 없음');
  }

  return {
    title: `${title} | 쉬운 길`,
    description,
    openGraph: { title, description, type: 'website', images: '/opengraph-image.png' },
    // 주소가 무한히 많다. 검색에는 /road 페이지만 올린다
    robots: { index: false },
  };
}

export default async function ResultPage(props: PageProps<'/result'>) {
  const search = parseSearch(await props.searchParams);

  if (!search) {
    return (
      <Shell>
        <p className="text-[15px] text-sub">출발지와 도착지가 없습니다.</p>
        <Link href="/" className="mt-4 inline-block text-[15px] font-medium underline">
          다시 검색하기
        </Link>
      </Shell>
    );
  }

  const outcome = await load(...keyOf(search));

  return (
    <Shell>
      <header className="mb-5">
        <Link href="/" className="text-[14px] text-sub hover:underline">
          ← 다시 검색
        </Link>
        <h1 className="mt-2 text-[24px] font-bold leading-snug tracking-tight md:text-[32px]">
          {search.originName} <span className="text-sub">→</span> {search.destinationName}
        </h1>
      </header>

      <div className="mt-5">
        {outcome.ok ? <Choices search={search} frontier={outcome.frontier} /> : <Failure message={outcome.message} />}
      </div>

      <Disclaimer compact />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-md flex-1 px-5 pb-12 pt-2 md:max-w-5xl md:px-8">{children}</main>;
}
