import { fetchCandidates, searchPlace } from './kakao';
import { distanceM } from './geo';
import { stagesOf, type Leg, type Stage, type Trip } from './stages';
import type { Coord, Place } from './types';

/**
 * 가까운 곳은 쉬운 길, 먼 곳은 합류와 고속도로가 나온다. 거리마다 방향을 흩어서 찾는다.
 * 경로를 왕복으로 부르므로 한 번에 카카오 길찾기를 최대 34회 쓴다. 무료 한도는 하루 1만 회다.
 */
const RINGS: Array<{ meters: number; bearings: number[]; take: number }> = [
  // 첫 단계로 쓸 만큼 단순한 길은 드물어서 가까운 곳은 두 곳씩 본다
  { meters: 1800, bearings: [0, 120, 240], take: 2 },
  { meters: 3500, bearings: [45, 135, 225, 315], take: 1 },
  { meters: 7500, bearings: [0, 90, 180, 270], take: 1 },
  { meters: 14000, bearings: [45, 165, 285], take: 1 },
];

/**
 * 카카오는 짧은 시간에 몰아 부르면 거절한다(code -10). 여럿이 동시에 찾을 때 생긴다.
 * 보통 0.5초면 답이 오므로 오래 기다리기보다 빨리 끊고, 잠깐 쉬었다 다시 부른다.
 */
const AT_ONCE = 5;
const TIMEOUT_MS = 1800;
const TRIES = 5;
const REST_MS = 700;

/** 차를 세울 수 있어도 연습하러 갈 만한 곳은 아니다. */
const NOT_FOR_PRACTICE = /전기차|충전소|노상|거주자|화물|임시|견인|장례|병원|차고지|버스/;

/** missed 는 끝내 답을 못 받은 길이 있다는 뜻. 이때 빈 단계는 "없다"가 아니라 "모른다"이다. */
export type Practice = { stages: Stage[]; missed: boolean };

export async function findStages(home: Coord): Promise<Practice> {
  const spots = RINGS.flatMap(({ meters, bearings, take }) =>
    bearings.map((deg) => ({ at: moved(home, meters, deg), radius: Math.round(meters * 0.45), take })),
  );
  const found = await mapLimited(spots, AT_ONCE, ({ at, radius }) => parkingNear(at, radius));

  const places = new Map<string, Place>();
  found.forEach((list, i) => {
    const fresh = (list ?? []).filter((p) => !places.has(p.id) && distanceM(home, p) > 800);
    for (const p of fresh.slice(0, spots[i].take)) places.set(p.id, p);
  });

  const targets = [...places.values()];
  const legs = await mapLimited(
    targets.flatMap((p): Array<[Coord, Coord]> => [[home, p], [p, home]]),
    AT_ONCE,
    ([from, to]) => leg(from, to),
  );
  const trips = targets.flatMap((p, i): Trip[] => {
    const [out, back] = [legs[i * 2], legs[i * 2 + 1]];
    return out && back ? [{ name: p.name, coord: { x: p.x, y: p.y }, out, back }] : [];
  });
  if (trips.length === 0) throw new Error('연습할 만한 곳을 찾지 못했습니다.');
  return { stages: stagesOf(trips), missed: found.includes(null) || legs.includes(null) };
}

async function parkingNear(at: Coord, radius: number): Promise<Place[]> {
  for (const query of ['공원 주차장', '공영주차장']) {
    const list = await searchPlace(query, 10, { at, radius, timeoutMs: TIMEOUT_MS });
    const usable = list.filter((p) => !NOT_FOR_PRACTICE.test(p.name));
    if (usable.length) return usable;
  }
  return [];
}

/** 도로 통제 등으로 갈 수 없는 곳은 undefined. 답을 못 받은 것(null)과 다르다. */
async function leg(from: Coord, to: Coord): Promise<Leg | undefined> {
  try {
    const [c] = await fetchCandidates('연습', from, to, { timeoutMs: TIMEOUT_MS });
    return { distance: c.distance, duration: c.duration, score: c.score };
  } catch (e) {
    if (e instanceof Error && /\(code \d+\)$/.test(e.message)) return undefined;
    throw e;
  }
}

function moved(from: Coord, meters: number, bearing: number): Coord {
  const r = (bearing * Math.PI) / 180;
  const lat = 111_320;
  return {
    x: from.x + (Math.sin(r) * meters) / (lat * Math.cos((from.y * Math.PI) / 180)),
    y: from.y + (Math.cos(r) * meters) / lat,
  };
}

/** 정해진 수만큼만 동시에 부른다. 끝내 실패한 것은 null 로 두고 나머지로 만든다. */
async function mapLimited<A, B>(items: A[], limit: number, run: (a: A) => Promise<B>): Promise<Array<B | null>> {
  const out: Array<B | null> = Array(items.length).fill(null);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await persist(() => run(items[i]));
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return out;
}

async function persist<B>(run: () => Promise<B>): Promise<B | null> {
  for (let n = 1; ; n++) {
    try {
      return await run();
    } catch {
      if (n === TRIES) return null;
      // 거절당한 것들이 한꺼번에 다시 몰리지 않게 흩는다
      await new Promise((r) => setTimeout(r, REST_MS * n * (0.7 + Math.random() * 0.6)));
    }
  }
}
