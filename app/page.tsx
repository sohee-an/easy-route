import { Disclaimer } from '@/components/Disclaimer';
import { RoadLinks } from '@/components/RoadLinks';
import { SearchForm } from '@/components/SearchForm';
import { ROADS } from '@/lib/roads';

/** 공유 링크로 처음 들어온 사람이 3초 안에 알아야 할 것. */
const POINTS = [
  {
    title: '어디에 있는지까지',
    body: '“유턴 1회”가 아니라 “출발 9.2km 지점에 유턴”이라고 알려드립니다.',
  },
  {
    title: '여유가 짧은 곳은 따로',
    body: '직전 안내에서 31m밖에 없는 좌회전처럼, 차로를 옮길 틈이 없는 지점을 표시합니다.',
  },
  {
    title: '걸리면 다른 길로',
    body: '피하고 싶은 게 있으면 그걸 덜 만나는 길을 찾아 시간 차이와 함께 보여드립니다.',
  },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-10 md:max-w-5xl md:px-8 md:py-20">
      <div className="md:grid md:grid-cols-2 md:items-start md:gap-14">
        <header className="md:pt-2">
          <h1 className="text-[28px] font-bold tracking-tight md:text-[40px]">쉬운 길</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 md:mt-3 md:text-[18px] dark:text-neutral-400">
            빠른 길 말고{' '}
            <strong className="font-semibold text-neutral-900 dark:text-neutral-100">덜 어려운 길</strong>. 출발 전에
            이 길에 뭐가 있는지 미리 확인하세요.
          </p>

          <ul className="mt-8 hidden space-y-5 md:block">
            {POINTS.map((p) => (
              <li key={p.title}>
                <h2 className="text-[15px] font-semibold">{p.title}</h2>
                <p className="mt-1 text-[14px] leading-relaxed text-neutral-500">{p.body}</p>
              </li>
            ))}
          </ul>

          <p className="mt-8 hidden text-[13px] text-neutral-400 md:block">
            길 안내 자체는 카카오맵이 합니다. 이 서비스는 어느 길로 갈지만 정해드립니다.
          </p>
        </header>

        <div className="mt-8 md:mt-0 md:rounded-2xl md:border md:border-neutral-200 md:p-7 dark:md:border-neutral-800">
          <SearchForm />
        </div>
      </div>

      {/* 좁은 화면에서는 폼이 먼저 보여야 하므로 설명을 아래로 내린다 */}
      <ul className="mt-10 space-y-5 md:hidden">
        {POINTS.map((p) => (
          <li key={p.title}>
            <h2 className="text-[15px] font-semibold">{p.title}</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-neutral-500">{p.body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-12 md:mt-20">
        <RoadLinks title="이런 길부터 미리 보기" roads={ROADS} />
      </div>

      <Disclaimer />
    </main>
  );
}
