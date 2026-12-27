import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFeedback, toNotionRow } from './feedback';

const road = 'gangnam-pangyo';

test('목록에 있는 길과 정해진 답만 받는다', () => {
  assert.deepEqual(parseFeedback({ road, verdict: 'match' }), { road, verdict: 'match', reason: null });
  assert.deepEqual(parseFeedback({ road, verdict: 'differ', reason: 'missed' }), { road, verdict: 'differ', reason: 'missed' });
  for (const bad of [
    null,
    'x',
    { road: '우리집-회사', verdict: 'match' },
    { road, verdict: 'differ' },
    { road, verdict: 'differ', reason: 'toString' },
    { road, verdict: 'match', reason: 'missed' },
    { road, verdict: '욕설' },
  ]) {
    assert.equal(parseFeedback(bad), null, JSON.stringify(bad));
  }
});

test('필요 없는 값은 저장할 것에 섞이지 않는다', () => {
  assert.deepEqual(Object.keys(parseFeedback({ road, verdict: 'match', email: 'a@b.c' })!), ['road', 'verdict', 'reason']);
});

test('노션에는 사람이 읽을 수 있는 말로 남긴다', () => {
  const row = toNotionRow({ road, verdict: 'differ', reason: 'missed' });
  assert.equal(row.길.title[0].text.content, '강남역 → 판교역');
  assert.equal(row.답.select.name, '달랐어요');
  assert.equal(row['뭐가 달랐나']?.select.name, '안 알려준 어려운 곳이 있었어요');
  assert.equal('뭐가 달랐나' in toNotionRow({ road, verdict: 'match', reason: null }), false);
});
