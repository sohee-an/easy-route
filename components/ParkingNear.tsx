import Link from 'next/link';
import { parkingAround } from '@/lib/kakao';
import { PARKING_RADIUS_M, pickParking } from '@/lib/parking';
import { toQuery, type Search } from '@/lib/query';

/** 도착해서 어디에 세울지까지가 초보의 걱정이다. */
export async function ParkingNear({ search }: { search: Search }) {
  if (search.destinationName.includes('주차장')) return null;
  const list = await parkingAround(search.destination, PARKING_RADIUS_M).then(pickParking, () => null);
  // 공항 길처럼 도착지가 이미 주차장이면 다시 권할 필요가 없다
  if (!list || list[0]?.meters < 5) return null;

  return (
    <section>
      <h2 className="text-[17px] font-bold">도착하면 어디에 세울까요</h2>
      {list.length === 0 ? (
        <p className="mt-1 text-[14px] leading-relaxed text-sub">
          도착지 {PARKING_RADIUS_M}m 안에서 주차장을 찾지 못했습니다. 출발 전에 세울 곳을 미리 알아보세요.
        </p>
      ) : (
        <>
          <p className="mt-1 text-[14px] leading-relaxed text-sub">
            빈자리와 요금, 외부 차를 받는지는 여기서 알 수 없습니다. 출발 전에 이름을 눌러 확인하세요.
          </p>
          <ul className="mt-3 space-y-2">
            {list.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-paper py-3 pl-4 pr-3">
                <a
                  href={`https://place.map.kakao.com/${p.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 py-1 hover:underline"
                >
                  <span className="block text-[15px] font-semibold leading-snug">{p.name}</span>
                  <span className="mt-0.5 block text-[13px] tabular-nums text-sub">
                    {p.isPublic && '공영, '}도착지에서 {p.meters}m
                  </span>
                </a>
                <Link
                  href={`/result?${toQuery({ ...search, destination: { x: p.x, y: p.y }, destinationName: p.name })}`}
                  prefetch={false}
                  className="shrink-0 rounded-xl bg-tile px-3.5 py-3 text-[14px] font-medium transition duration-200 hover:bg-line active:scale-[0.98]"
                >
                  여기로 가기
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
