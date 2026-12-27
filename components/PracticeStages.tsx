'use client';

import Link from 'next/link';
import { Check } from '@phosphor-icons/react/dist/ssr';
import type { Picked } from './PlaceInput';
import { TAGS } from '@/lib/prefs';
import { toQuery } from '@/lib/query';
import { createSavedSet } from '@/lib/savedSet';
import { STAGE_IDS, type Leg, type Stage, type Trip } from '@/lib/stages';
import { amountOf } from '@/lib/tagResult';

const done = createSavedSet('easy-route:practice', STAGE_IDS);

const about = (leg: Leg) => `${(leg.distance / 1000).toFixed(1)}km, ${Math.round(leg.duration / 60)}분`;

export function PracticeStages({ stages, missed, home }: { stages: Stage[]; missed: boolean; home: Picked }) {
  const finished = done.useSaved();
  const shown = stages.filter((s): s is Stage & { trip: Trip } => s.trip !== null);
  const missing = stages.filter((s) => !s.trip).map((s) => s.title);
  const now = shown.find((s) => !finished.includes(s.id));

  return (
    <section>
      <h2 className="text-[19px] font-bold">{now ? `이번에는 ${now.title}` : '여기 나온 코스를 모두 다녀왔습니다'}</h2>
      <p className="mt-1 text-[14px] leading-relaxed text-sub">
        처음에는 운전에 익숙한 사람과 함께 타세요. 주차장 운영 시간과 요금은 출발 전에 확인하세요.
      </p>

      {!missed && !shown.some((s) => s.id === 'first' || s.id === 'left') && (
        <p className="mt-4 rounded-xl bg-caution-soft px-3.5 py-3 text-[14px] leading-relaxed">
          <strong className="font-semibold">이 근처에서는 첫 연습으로 알맞은 쉬운 길을 찾지 못했습니다.</strong> 큰 역이나 번화가
          대신 조용한 동네나 아파트 이름을 출발지로 넣어보세요.
        </p>
      )}

      <ol className="mt-5">
        {shown.map((s, i) => {
          const checked = finished.includes(s.id);
          const current = s === now;
          return (
            <li key={s.id} className="rise relative flex gap-3.5 pb-4" style={{ '--i': i } as React.CSSProperties}>
              {i < shown.length - 1 && <span aria-hidden className="absolute bottom-0 left-[14px] top-5 w-1 bg-line" />}
              <span
                aria-hidden
                className={[
                  'relative mt-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-bold',
                  checked || current ? 'bg-accent text-on-accent' : 'bg-tile text-sub',
                ].join(' ')}
              >
                {checked ? <Check size={17} weight="bold" /> : i + 1}
              </span>

              <div className={`min-w-0 flex-1 rounded-2xl border bg-paper p-4 md:p-5 ${current ? 'border-accent' : 'border-transparent'}`}>
                <h3 className="text-[17px] font-bold">{s.title}</h3>
                <p className="mt-1 text-[14px] leading-relaxed text-sub">{s.hint}</p>
                <p className="mt-3 text-[16px] font-semibold">{s.trip.name}</p>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <LegLink label="가는 길" leg={s.trip.out} counts={s.counts} from={home} to={s.trip} />
                  <LegLink label="오는 길" leg={s.trip.back} counts={s.counts} from={s.trip} to={home} />
                </div>

                <button
                  type="button"
                  aria-pressed={checked}
                  onClick={() => done.toggle(s.id)}
                  className="mt-2 w-full rounded-xl border border-line py-3 text-[15px] font-medium transition duration-200 hover:border-accent active:scale-[0.98]"
                >
                  {checked ? '다녀왔어요 취소' : '다녀왔어요'}
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      {missing.length > 0 && (
        <p className="mt-1 text-[14px] leading-relaxed text-sub">
          {missed
            ? `지금 길 정보를 다 받지 못해 ${missing.join(', ')} 코스가 빠졌습니다. 잠시 뒤 새로고침해 주세요.`
            : `${missing.join(', ')}에 알맞은 길은 이 근처에서 찾지 못했습니다.`}
        </p>
      )}
    </section>
  );
}

function LegLink({
  label,
  leg,
  counts,
  from,
  to,
}: {
  label: string;
  leg: Leg;
  counts: Stage['counts'];
  from: Picked;
  to: Picked;
}) {
  const query = toQuery({
    origin: from.coord,
    destination: to.coord,
    originName: from.name,
    destinationName: to.name,
    tags: [],
  });
  return (
    // 미리 불러오면 누르지 않아도 카카오 호출이 나간다
    <Link
      href={`/result?${query}`}
      prefetch={false}
      className="rounded-xl bg-tile px-3.5 py-3 transition duration-200 hover:bg-line active:scale-[0.98]"
    >
      <span className="block text-[15px] font-semibold text-accent">{label} 보기</span>
      <span className="mt-0.5 block text-[13px] tabular-nums text-sub">{about(leg)}</span>
      {counts.map((t) => (
        <span key={t} className="block text-[13px] tabular-nums text-sub">
          {TAGS[t].label} {amountOf(leg.score, t)}회
        </span>
      ))}
    </Link>
  );
}
