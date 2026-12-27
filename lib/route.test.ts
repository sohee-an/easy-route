import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hazardsOf, towardOf } from './hazard';
import { returnHref, parseSearch, type Search } from './query';
import { ROADS } from './roads';
import { MVP_TAGS, TAGS } from './prefs';
import { scoreRoute, weightOf } from './score';
import { describe, tagResultsOf } from './tagResult';
import type { Guide } from './types';

/** 빌드할 때마다 돈다. 하나라도 깨지면 배포되지 않고 예전 버전이 남는다. */

const guide = (type: number, guidance: string, distance = 1000): Guide => ({
  name: '',
  x: 127,
  y: 37,
  distance,
  duration: 60,
  type,
  guidance,
  road_index: 0,
});
const hazards = (guides: Guide[]) => hazardsOf(scoreRoute([{ distance: 0, duration: 0, roads: [], guides }]));

test('고속도로와 도시고속 입구는 하나도 빠지지 않는다', () => {
  for (const type of [10, 11, 12, 45, 46, 47, 49]) {
    assert.equal(hazards([guide(type, '입구')]).length, 1, `코드 ${type}`);
  }
});

test('유턴, 좌회전, 회전교차로가 나온다', () => {
  for (const type of [1, 3, 23, 70, 75, 81]) {
    assert.equal(hazards([guide(type, '안내')]).length, 1, `코드 ${type}`);
  }
});

test('모르는 코드는 버리지 않고 카카오 문구를 그대로 보여준다', () => {
  const [h] = hazards([guide(999, '새 도로 방면으로 신기한 진입')]);
  assert.equal(h.label, '새 도로 방면으로 신기한 진입');
  assert.equal(h.toward, '');
});

test('여유 있는 우회전은 빼고, 바로 이어지는 우회전은 넣는다', () => {
  assert.equal(hazards([guide(2, '우회전', 800)]).length, 0);
  const [h] = hazards([guide(2, '우회전', 60)]);
  assert.equal(h.tight, true);
});

test('8곳까지는 다 보여주고, 더 많으면 어려운 6곳을 먼저 보여준다', () => {
  const lefts = (n: number) => Array.from({ length: n }, () => guide(1, '좌회전'));
  assert.equal(hazards(lefts(8)).filter((h) => h.main).length, 8);

  const many = hazards([...lefts(9), guide(3, '유턴')]);
  assert.equal(many.length, 10, '숨긴 것도 결과에는 남아야 한다');
  assert.equal(many.filter((h) => h.main).length, 6);
  assert.equal(many.find((h) => h.label === '유턴')?.main, true);
  assert.deepEqual(many.map((h) => h.atMeters), many.map((h) => h.atMeters).sort((a, b) => a - b));
});

test('방면 이름만 뽑는다', () => {
  assert.equal(towardOf('판교IC 방면으로 좌회전'), '판교IC 방면');
  assert.equal(towardOf('하남시청,팔당대교 덕소삼패,춘천 방면으로 고속도로 입구'), '하남시청, 팔당대교, 덕소삼패, 춘천 방면');
  assert.equal(towardOf('좌회전'), '');
});

test('돌아오는 길은 출발과 도착만 바뀌고 두 번이면 처음으로 돌아온다', () => {
  const s: Search = {
    origin: { x: 127.1, y: 37.1 },
    destination: { x: 128.2, y: 36.2 },
    originName: '강남역',
    destinationName: '도착지',
    tags: ['uturn'],
  };
  const parse = (href: string) => parseSearch(Object.fromEntries(new URL(href, 'http://a').searchParams))!;
  const back = parse(returnHref(s));
  assert.deepEqual(back, {
    origin: s.destination,
    destination: s.origin,
    originName: '출발지',
    destinationName: '강남역',
    tags: ['uturn'],
  });
  assert.deepEqual(parse(returnHref(back)), s);
});

test('길 페이지 주소는 겹치지 않는다', () => {
  assert.equal(new Set(ROADS.map((r) => r.slug)).size, ROADS.length);
});

test('고를 수 있는 태그는 모두 피했는지 셀 수 있다', () => {
  for (const t of MVP_TAGS) {
    assert.ok(TAGS[t].verifiable, t);
    for (const type of TAGS[t].types ?? []) assert.notEqual(weightOf(type), null, `${t} ${type}`);
  }
});

test('고른 것이 줄었는지 있는 그대로 말한다', () => {
  const score = (...types: number[]) =>
    scoreRoute([{ distance: 0, duration: 0, roads: [], guides: types.map((t) => guide(t, '안내')) }]);
  const say = (after: number[], before: number[]) =>
    describe(tagResultsOf(score(...after), score(...before), ['leftTurn'])[0]);
  assert.equal(say([], [1, 1]), '피했어요');
  assert.equal(say([1], [1, 1, 1]), '3회 → 1회');
  assert.equal(say([1, 1], [1, 1]), '2회');
  assert.equal(say([1, 1], [1]), '1회 → 2회');
  assert.equal(say([], []), '원래 없어요');
});
