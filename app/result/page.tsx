import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Disclaimer } from '@/components/Disclaimer';
import { ResultView } from '@/components/ResultView';
import { Toast } from '@/components/Toast';
import { buildFrontier, type Frontier } from '@/lib/frontier';
import { TAGS } from '@/lib/prefs';
import { parseSearch, type Search } from '@/lib/query';
import { reasonsOf } from '@/lib/reasons';
import { toView } from '@/lib/view';
import { object, subject } from '@/lib/korean';
import type { AvoidTag } from '@/lib/types';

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
    openGraph: { title, description, type: 'website' },
  };
}

export default async function ResultPage(props: PageProps<'/result'>) {
  const search = parseSearch(await props.searchParams);

  if (!search) {
    return (
      <Shell>
        <p className="text-[15px] text-neutral-600 dark:text-neutral-400">출발지와 도착지가 없습니다.</p>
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
        <Link href="/" className="text-[13px] text-neutral-500 hover:underline">
          ← 다시 검색
        </Link>
        <h1 className="mt-2 text-[19px] font-semibold leading-snug md:text-[24px]">
          {search.originName} <span className="text-neutral-400">→</span> {search.destinationName}
        </h1>
      </header>

      <div className="mt-5">
        {outcome.ok ? <Choices search={search} frontier={outcome.frontier} /> : <Failure message={outcome.message} />}
      </div>

      <Disclaimer compact />
    </Shell>
  );
}

function Choices({ search, frontier }: { search: Search; frontier: Frontier }) {
  const gentlest = frontier.choices.reduce((a, b) =>
    b.candidate.score.total < a.candidate.score.total ? b : a,
  );
  // 후보가 하나뿐이면 "가장 순함"이라고 붙일 이유가 없다
  const views = frontier.choices.map((c) =>
    toView(c, search.origin, search.destination, c === gentlest && frontier.choices.length > 1),
  );
  const unmet = search.tags.length > 0 && !frontier.choices.some((c) => c.honored);
  const notice = absenceNotice(frontier.absent);
  const unmetLabels = search.tags.map((t) => TAGS[t].label).join(', ');

  return (
    <>
      {unmet && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {unmetLabels}
          {object(unmetLabels)} 완전히 피하는 길은 없습니다. 가장 적게 만나는 길을 보여드립니다.
        </p>
      )}

      {/*
        key 가 없으면 URL 은 바뀌는데 주 화면이 옛 선택에 머문다 — useState 초기값은
        마운트할 때 한 번만 돌기 때문이다. 피하겠다고 고른 걸 그대로 보여주게 된다.
      */}
      <ResultView
        key={search.tags.join(',')}
        choices={views}
        search={search}
        primary={frontier.primary}
      />

      {notice && <Toast message={notice} />}

      {frontier.choices.length === 1 && (
        <p className="mt-4 text-[13px] leading-relaxed text-neutral-500">
          이 구간은 후보가 하나뿐입니다. 다른 길로 가도 더 순해지지 않습니다.
        </p>
      )}
    </>
  );
}

/** 고른 조건이 이 구간에 애초에 없을 때의 문구. */
function absenceNotice(absent: AvoidTag[]): string | null {
  if (!absent.length) return null;
  const labels = absent.map((t) => TAGS[t].label).join(', ');
  return `이 구간엔 ${labels}${subject(labels)} 없습니다. 안 골라도 같은 결과예요.`;
}

function Failure({ message }: { message: string }) {
  return (
    <p className="rounded-xl bg-red-50 px-4 py-3 text-[13px] leading-relaxed text-red-900 dark:bg-red-950/40 dark:text-red-200">
      경로를 찾지 못했습니다. 출발지나 도착지 주변에 차로 갈 수 있는 도로가 없을 수 있습니다.
      <br />
      <span className="opacity-70">{message}</span>
    </p>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-md flex-1 px-5 py-8 md:max-w-5xl md:px-8">{children}</main>;
}
