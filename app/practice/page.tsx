import { Suspense } from 'react';
import type { Metadata } from 'next';
import { PracticeForm } from '@/components/PracticeForm';
import { PracticeStages } from '@/components/PracticeStages';
import { Disclaimer } from '@/components/Disclaimer';
import { findStages } from '@/lib/practice';
import { parseHome } from '@/lib/query';
import type { Coord } from '@/lib/types';

const title = '초보운전 연습 코스 추천, 집 근처 쉬운 길부터 | 쉬운 길';
const description =
  '집 근처에서 운전 연습하기 좋은 길을 쉬운 순서로 골라드립니다. 가까운 곳부터 좌회전, 차로 바꾸기, 합류, 고속도로까지 하나씩 늘려가세요.';

export async function generateMetadata(props: PageProps<'/practice'>): Promise<Metadata> {
  const home = parseHome(await props.searchParams);
  return {
    title,
    description,
    alternates: { canonical: '/practice' },
    openGraph: { title, description, type: 'website', url: '/practice', images: '/opengraph-image.png' },
    // 집 위치가 든 주소는 검색에 올리지 않는다
    ...(home && { robots: { index: false } }),
  };
}

export default async function PracticePage(props: PageProps<'/practice'>) {
  const home = parseHome(await props.searchParams);

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 pb-12 pt-4 md:max-w-5xl md:px-8 md:pt-12">
      <div className="md:grid md:grid-cols-[320px_minmax(0,1fr)] md:items-start md:gap-10 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-16">
        <div>
          <h1 className="text-[28px] font-bold leading-[1.3] tracking-tight md:text-[34px]">
            집 근처에서
            <br />
            쉬운 길부터 연습하세요
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-sub">
            다녀올 만한 주차장을 찾아 쉬운 순서로 골라드립니다. 한 단계씩 늘려가면 됩니다.
          </p>
          <PracticeForm key={home ? `${home.coord.x},${home.coord.y}` : ''} home={home} />
        </div>

        <div className="mt-8 md:mt-0">
          {home ? (
            <Suspense key={`${home.coord.x},${home.coord.y}`} fallback={<Waiting />}>
              <Stages name={home.name} coord={home.coord} />
            </Suspense>
          ) : (
            <Order />
          )}
        </div>
      </div>
      <Disclaimer compact />
    </main>
  );
}

async function Stages({ name, coord }: { name: string; coord: Coord }) {
  const practice = await findStages(coord).catch(() => null);
  if (!practice) {
    return (
      <p className="rounded-2xl bg-paper p-5 text-[15px] leading-relaxed text-sub">
        이 근처에서 연습할 만한 길을 찾지 못했습니다. 가까운 역이나 큰 건물 이름으로 다시 찾아보세요.
      </p>
    );
  }
  return <PracticeStages {...practice} home={{ name, coord }} />;
}

/** 아직 출발지를 안 넣었을 때. 무엇이 나올지 미리 보여준다. */
function Order() {
  const steps = [
    ['가까운 곳 다녀오기', '우회전과 좌회전 몇 번'],
    ['좌회전 익히기', '도는 동안 내 차선 따라가기'],
    ['차로 바꾸기', '갈림길 앞에서 미리 옮기기'],
    ['도시고속도로 합류하기', '속도를 맞춰 들어가기'],
    ['고속도로 타보기', '들어가고 나오는 곳 미리 알기'],
  ];
  return (
    <section className="rounded-2xl bg-paper p-5 md:p-6">
      <h2 className="text-[17px] font-bold">이런 순서로 골라드립니다</h2>
      <ol className="mt-4">
        {steps.map(([name, body], i) => (
          <li key={name} className="relative flex gap-3.5 pb-5 last:pb-0">
            {i < steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-[10px] top-3 w-1 bg-line" />}
            <span aria-hidden className="relative mx-1 mt-1 h-4 w-4 shrink-0 rounded-full border-4 border-accent bg-paper" />
            <span>
              <span className="block text-[16px] font-semibold">{name}</span>
              <span className="mt-0.5 block text-[14px] text-sub">{body}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Waiting() {
  return (
    <div role="status">
      <p className="text-[15px] font-medium text-sub">근처 길을 오가는 양쪽 다 살펴보고 있습니다.</p>
      <div aria-hidden className="mt-4 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-tile motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
