import { Suspense } from 'react';
import { ParkingNear } from '@/components/ParkingNear';
import { ResultView } from '@/components/ResultView';
import type { Frontier } from '@/lib/frontier';
import { toQuery, type Search } from '@/lib/query';
import { toView } from '@/lib/view';

export function Choices({ search, frontier }: { search: Search; frontier: Frontier }) {
  const gentlest = frontier.choices.reduce((a, b) =>
    b.candidate.score.total < a.candidate.score.total ? b : a,
  );
  // 후보가 하나뿐이면 "가장 순함"이라고 붙일 이유가 없다
  const views = frontier.choices.map((c) =>
    toView(
      c,
      search.origin,
      search.destination,
      c === gentlest && frontier.choices.length > 1,
      frontier.plain,
      search.tags,
    ),
  );

  return (
    <>
      {/*
        key 가 없으면 URL 은 바뀌는데 주 화면이 옛 선택에 머문다 — useState 초기값은
        마운트할 때 한 번만 돌기 때문이다. 피하겠다고 고른 걸 그대로 보여주게 된다.
      */}
      <ResultView
        key={toQuery(search)}
        choices={views}
        search={search}
        primary={frontier.primary}
        parking={
          <Suspense fallback={null}>
            <ParkingNear search={search} />
          </Suspense>
        }
      />

      {frontier.choices.length === 1 && (
        <p className="mt-4 text-[13px] leading-relaxed text-sub">
          이 구간은 후보가 하나뿐입니다. 다른 길로 가도 더 순해지지 않습니다.
        </p>
      )}
    </>
  );
}

export function Failure({ message }: { message: string }) {
  return (
    <p className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] leading-relaxed text-danger">
      경로를 찾지 못했습니다. 출발지나 도착지 주변에 차로 갈 수 있는 도로가 없을 수 있습니다.
      공항이나 역처럼 넓은 곳은 주차장 이름으로 다시 찾아보세요.
      <br />
      <span className="opacity-70">{message}</span>
    </p>
  );
}
