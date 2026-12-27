import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreRoute } from './score';
import { stagesOf, STAGE_IDS, type Trip } from './stages';

const [LEFT, LANE, CITY_IN, HIGHWAY_IN, ROUND] = [1, 5, 45, 10, 72];
const leg = (types: number[], km = 3) => ({
  distance: km * 1000,
  duration: 600,
  score: scoreRoute([
    {
      distance: 0,
      duration: 0,
      roads: [],
      guides: types.map((type) => ({ type, name: '', guidance: '', distance: 700, duration: 0, road_index: 0, x: 0, y: 0 })),
    },
  ]),
});
const trip = (name: string, out: number[], back: number[], km?: number): Trip => ({
  name,
  coord: { x: 0, y: 0 },
  out: leg(out, km),
  back: leg(back, km),
});
const at = (trips: Trip[]) => Object.fromEntries(stagesOf(trips).map((s) => [s.id, s.trip?.name ?? null]));

test('쉬운 것부터 하나씩 늘어난다', () => {
  const got = at([
    trip('고속', [HIGHWAY_IN], [LEFT], 25),
    trip('합류', [CITY_IN], []),
    trip('차로', [LANE], [LEFT]),
    trip('좌회전', [LEFT, LEFT, LEFT], [LEFT, LEFT]),
    trip('가까운', [LEFT], []),
  ]);
  assert.deepEqual(got, { first: '가까운', left: '좌회전', lane: '차로', merge: '합류', motorway: '고속' });
});

test('갈 때 쉬워도 올 때 고속도로를 타면 첫 코스로 권하지 않는다', () => {
  const got = at([trip('함정', [], [HIGHWAY_IN])]);
  assert.equal(got.first, null);
  assert.equal(got.motorway, '함정');
});

test('너무 먼 곳은 고속도로 연습에만 쓴다', () => {
  assert.equal(at([trip('먼 곳', [LANE], [], 29)]).lane, null);
});

test('회전교차로 단계는 근처에 있을 때만 나온다', () => {
  assert.equal('roundabout' in at([trip('가까운', [LEFT], [])]), false);
  const ids = stagesOf([trip('교차로', [ROUND], [])]).map((s) => s.id);
  assert.deepEqual(ids, STAGE_IDS);
});
