import { distanceM } from './geo';

export type Parking = { id: string; name: string; isPublic: boolean; meters: number; x: number; y: number };

/** 걸어갈 만한 거리 */
export const PARKING_RADIUS_M = 700;

/** 이름만 봐도 아무나 댈 수 없는 곳. 나머지도 확인해보라고 화면이 말한다. */
const NOT_FOR_VISITORS = /아파트|오피스텔|레지던스|거주자|전기차|충전|화물|버스|견인|차고지|직원|임직원/;

/** 공영주차장을 먼저 두 곳까지, 나머지는 가까운 순서로 채운다. 한 건물에 이름만 다른 것은 하나로 본다. */
export function pickParking(list: Parking[], max = 3): Parking[] {
  const usable = list.filter((p) => !NOT_FOR_VISITORS.test(p.name));
  const picked: Parking[] = [];
  const add = (p: Parking) => {
    if (picked.length < max && picked.every((o) => distanceM(o, p) > 25)) picked.push(p);
  };
  usable.filter((p) => p.isPublic).slice(0, 2).forEach(add);
  usable.forEach(add);
  return picked.sort((a, b) => a.meters - b.meters);
}
