import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFeedback } from './feedback';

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
