import { amountOf } from './tagResult';
import type { AvoidTag, Coord, ScoreResult } from './types';

/** 연습은 돌아오는 길까지가 한 번이다. 갈 때 없던 좌회전이 올 때 다섯 번 나오기도 한다. */
export type Trip = {
  name: string;
  coord: Coord;
  out: Leg;
  back: Leg;
};
export type Leg = { distance: number; duration: number; score: ScoreResult };

export type StageId = 'first' | 'left' | 'roundabout' | 'lane' | 'merge' | 'motorway';
export type Stage = { id: StageId; title: string; hint: string; counts: AvoidTag[]; trip: Trip | null };

const inTrip = (t: Trip, tag: AvoidTag) => amountOf(t.out.score, tag) + amountOf(t.back.score, tag);
const has = (t: Trip, ...tags: AvoidTag[]) => tags.some((tag) => inTrip(t, tag) > 0);
const difficulty = (t: Trip) => t.out.score.total + t.back.score.total;

/** 연습하러 가는 데만 한 시간이 걸리면 안 간다. 고속도로만 예외로 둔다. */
const near = (t: Trip) => t.out.distance <= 20_000;
/** 좌우로 도는 것 말고는 배울 게 없는 길. */
const plain = (t: Trip) => !has(t, 'laneChange', 'roundabout', 'uturn', 'underpass', 'merge', 'motorway');

/**
 * 쉬운 것부터 하나씩만 새로 배우게 단계를 나눈다. 아래 단계에는 위 단계의 것이 나오지 않는다.
 * 첫 단계의 상한은 네 동네에서 재보고 정했다. 왕복 좌회전이 0회인 길은 거의 없다.
 */
export function stagesOf(trips: Trip[]): Stage[] {
  const sorted = [...trips].sort((a, b) => difficulty(a) - difficulty(b));
  const pick = (ok: (t: Trip) => boolean) => sorted.find((t) => (near(t) || has(t, 'motorway')) && ok(t)) ?? null;

  const first = pick((t) => plain(t) && inTrip(t, 'leftTurn') <= 5);
  const firstLefts = first ? inTrip(first, 'leftTurn') : 0;
  const roundabout = pick((t) => has(t, 'roundabout') && !has(t, 'laneChange', 'merge', 'motorway'));

  const stages: Stage[] = [
    {
      id: 'first',
      title: '가까운 곳 다녀오기',
      hint: '우회전과 좌회전 몇 번이면 됩니다. 차선 안에서 똑바로 가는 데만 집중하세요.',
      counts: ['leftTurn'],
      trip: first,
    },
    {
      id: 'left',
      title: '좌회전 익히기',
      hint: '신호를 확인하고, 도는 동안 내 차선을 따라가는 연습입니다.',
      counts: ['leftTurn'],
      trip: pick((t) => plain(t) && t !== first && inTrip(t, 'leftTurn') >= Math.max(4, firstLefts + 1)),
    },
    {
      id: 'lane',
      title: '차로 바꾸기',
      hint: '갈림길 앞에서 미리 옆 차로로 옮기는 연습입니다.',
      counts: ['laneChange', 'leftTurn'],
      trip: pick((t) => has(t, 'laneChange') && !has(t, 'merge', 'motorway')),
    },
    {
      id: 'merge',
      title: '도시고속도로 합류하기',
      hint: '속도를 맞춰 옆 차 사이로 들어가는 연습입니다.',
      counts: ['merge', 'laneChange'],
      trip: pick((t) => has(t, 'merge') && !has(t, 'motorway')),
    },
    {
      id: 'motorway',
      title: '고속도로 타보기',
      hint: '들어가고 나오는 곳을 미리 외워두면 훨씬 편합니다.',
      counts: ['motorway', 'laneChange'],
      trip: pick((t) => has(t, 'motorway')),
    },
  ];
  // 회전교차로는 없는 동네가 많다. 없다고 알리는 것도 군더더기라 있을 때만 끼운다
  if (roundabout) {
    stages.splice(2, 0, {
      id: 'roundabout',
      title: '회전교차로 돌기',
      hint: '안에서 돌고 있는 차가 먼저입니다. 멈췄다가 틈이 나면 들어가세요.',
      counts: ['roundabout', 'leftTurn'],
      trip: roundabout,
    });
  }
  return stages;
}

export const STAGE_IDS: StageId[] = ['first', 'left', 'roundabout', 'lane', 'merge', 'motorway'];
