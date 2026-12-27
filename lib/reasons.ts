import type { ScoreResult } from './types';

/** 결과 화면의 근거 표시 — "유턴 1회, 합류 3회". 점수만으로는 사용자가 검증할 수 없다. */
export type Reason = { label: string; value: string };

const sum = (sc: ScoreResult, types: number[]) =>
  types.reduce((a, t) => a + (sc.counts[t] ?? 0), 0);

export function reasonsOf(sc: ScoreResult): Reason[] {
  const out: Reason[] = [];
  const push = (label: string, n: number, unit = '회') => {
    if (n > 0) out.push({ label, value: `${n}${unit}` });
  };

  push('유턴', sum(sc, [3, 23]));
  // avoid=motorway 는 도시고속화도로를 못 피한다. 뭉뚱그리면 "고속도로 없음" 알림과
  // "고속 합류 1회" 근거가 화면에서 서로 어긋난다
  push('고속도로 진출입', sum(sc, [7, 8, 9, 10, 11, 12, 49]));
  push('도시고속 진출입', sum(sc, [42, 43, 44, 45, 46, 47]));
  push('왼쪽 분기', sum(sc, [5]));
  push('좌회전', sum(sc, [1, 24, 25, 26, 27, 28]));
  push('회전교차로', sum(sc, Array.from({ length: 12 }, (_, i) => 70 + i)));
  if (sc.alleyMeters > 200) out.push({ label: '골목', value: `${sc.alleyMeters}m` });

  return out;
}

export const NO_REASON = '큰 조작 없음';
