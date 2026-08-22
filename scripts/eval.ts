/**
 * 배치 평가 — 채점이 "제품으로 성립하는지"를 본다. 두 가지 질문.
 *
 *   1. 최저점 후보가 기본 경로와 얼마나 자주 다른가?
 *      거의 항상 같으면 추천할 게 없다 = 제품이 없다.
 *   2. 점수가 거리의 대리변수는 아닌가?
 *      길면 안내가 많아 점수도 오른다. 상관이 너무 높으면
 *      "쉬운 길"이 아니라 "짧은 길"을 재고 있는 것이다.
 *
 *   npm run eval
 */
import { fetchCandidates } from '../lib/kakao';
import type { Candidate, Coord, RouteOptions } from '../lib/types';

try {
  process.loadEnvFile('.env');
} catch {}

/** 좌표는 경도,위도. 장거리·중거리·시내 단거리를 섞었다 (초보 일상 주행은 짧다). */
const ROUTES: Array<[string, Coord, Coord]> = [
  ['판교→서울역', { x: 127.1112, y: 37.3947 }, { x: 126.9707, y: 37.5547 }],
  ['수원역→에버랜드', { x: 127.0, y: 37.266 }, { x: 127.202, y: 37.294 }],
  ['여의도→잠실', { x: 126.924, y: 37.521 }, { x: 127.1, y: 37.513 }],
  ['강릉→속초', { x: 128.899, y: 37.764 }, { x: 128.591, y: 38.207 }],
  ['부산역→해운대', { x: 129.0403, y: 35.1151 }, { x: 129.16, y: 35.163 }],
  ['제주시→서귀포', { x: 126.5312, y: 33.4996 }, { x: 126.56, y: 33.254 }],
  ['세종→조치원', { x: 127.2591, y: 36.504 }, { x: 127.2965, y: 36.6008 }],
  ['대전역→유성', { x: 127.4348, y: 36.3316 }, { x: 127.3435, y: 36.3624 }],
  ['광주역→송정', { x: 126.9105, y: 35.1652 }, { x: 126.7913, y: 35.1361 }],
  ['대구역→수성구', { x: 128.5963, y: 35.8776 }, { x: 128.6303, y: 35.8264 }],
  ['강남역→서초', { x: 127.0276, y: 37.4979 }, { x: 127.0074, y: 37.4837 }],
  ['홍대→연남', { x: 126.9236, y: 37.5563 }, { x: 126.9256, y: 37.5638 }],
  ['일산→상암', { x: 126.7688, y: 37.6584 }, { x: 126.8895, y: 37.5794 }],
  ['인천시청→송도', { x: 126.7052, y: 37.4563 }, { x: 126.6395, y: 37.3826 }],
];

const PLANS: Array<{ label: string; options: RouteOptions }> = [
  { label: '기본', options: { priority: 'RECOMMEND' } },
  { label: '거리', options: { priority: 'DISTANCE' } },
  { label: '고속회피', options: { avoid: ['motorway'] } },
  { label: '대안', options: { alternatives: true } },
];

const pad = (s: string, n: number) => {
  const w = [...s].reduce((a, c) => a + (/[\uAC00-\uD7AF\u3000-\u303F]/.test(c) ? 2 : 1), 0);
  return s + ' '.repeat(Math.max(0, n - w));
};
const padL = (s: string, n: number) => {
  const w = [...s].reduce((a, c) => a + (/[\uAC00-\uD7AF\u3000-\u303F]/.test(c) ? 2 : 1), 0);
  return ' '.repeat(Math.max(0, n - w)) + s;
};

function pearson(xs: number[], ys: number[]): number {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) ** 2;
    dy += (ys[i] - my) ** 2;
  }
  return num / Math.sqrt(dx * dy);
}

type Row = { name: string; base: Candidate; best: Candidate; all: Candidate[] };

async function main() {
  const rows: Row[] = [];

  for (const [name, o, d] of ROUTES) {
    const settled = await Promise.all(
      PLANS.map(async (p) => {
        try {
          return await fetchCandidates(p.label, o, d, p.options);
        } catch (e) {
          // 실패 자체가 데이터다. 특히 code 102/103(주변 도로 없음)은
          // UI에서 "이 위치로는 길찾기가 안 됩니다"로 처리해야 하는 케이스.
          console.error(`  ✗ ${name} / ${p.label}: ${(e as Error).message}`);
          return [] as Candidate[];
        }
      }),
    );
    const all = settled.flat();
    const base = all.find((c) => c.label === '기본');
    if (!base || all.length === 0) {
      console.error(`  ✗ ${name} 실패`);
      continue;
    }
    const best = all.reduce((a, b) => (b.score.total < a.score.total ? b : a));
    rows.push({ name, base, best, all });
  }

  // ── 구간별 ──
  console.log(
    '\n' + pad('구간', 18) + padL('거리', 8) + padL('기본점수', 10) + padL('최선', 8) +
      padL('개선', 8) + '  ' + pad('이긴 옵션', 12) + padL('추가거리', 10) + padL('추가시간', 10),
  );
  console.log('─'.repeat(86));

  for (const r of rows) {
    const gain = ((r.base.score.total - r.best.score.total) / r.base.score.total) * 100;
    const same = r.best.score.total >= r.base.score.total - 0.05;
    const dDist = r.best.distance - r.base.distance;
    const dTime = Math.round((r.best.duration - r.base.duration) / 60);
    console.log(
      pad(r.name, 18) +
        padL((r.base.distance / 1000).toFixed(1) + 'km', 8) +
        padL(r.base.score.total.toFixed(1), 10) +
        padL(r.best.score.total.toFixed(1), 8) +
        padL(same ? '—' : `-${gain.toFixed(0)}%`, 8) +
        '  ' + pad(same ? '기본' : r.best.label.split(' ')[0], 12) +
        padL(same ? '—' : `${dDist >= 0 ? '+' : ''}${(dDist / 1000).toFixed(1)}km`, 10) +
        padL(same ? '—' : `${dTime >= 0 ? '+' : ''}${dTime}분`, 10),
    );
  }

  // ── 질문 1: 추천할 게 있는가 ──
  const improved = rows.filter((r) => r.best.score.total < r.base.score.total - 0.05);
  const gains = improved.map((r) => ((r.base.score.total - r.best.score.total) / r.base.score.total) * 100);
  const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0);

  console.log(`\n══ 질문 1. 기본 경로보다 나은 후보가 있는가 ══`);
  console.log(`   ${improved.length}/${rows.length} 구간 (${((improved.length / rows.length) * 100).toFixed(0)}%)`);
  if (gains.length) {
    console.log(`   개선폭 중앙값 ${median(gains).toFixed(0)}%, 최대 ${Math.max(...gains).toFixed(0)}%`);
  }
  const winners = new Map<string, number>();
  for (const r of improved) {
    const k = r.best.label.split(' ')[0];
    winners.set(k, (winners.get(k) ?? 0) + 1);
  }
  console.log('   이긴 옵션: ' + [...winners].map(([k, v]) => `${k} ${v}회`).join(', '));

  // ── 질문 2: 점수가 거리인가 ──
  const flat = rows.flatMap((r) => r.all);
  const rAll = pearson(flat.map((c) => c.distance), flat.map((c) => c.score.total));
  // 같은 구간 안에서만 비교 — 구간 간 길이 차이를 제거한다
  const within: Array<[number, number]> = [];
  for (const r of rows) {
    const md = r.all.reduce((a, c) => a + c.distance, 0) / r.all.length;
    const ms = r.all.reduce((a, c) => a + c.score.total, 0) / r.all.length;
    for (const c of r.all) within.push([c.distance - md, c.score.total - ms]);
  }
  const rWithin = within.length > 2 ? pearson(within.map((w) => w[0]), within.map((w) => w[1])) : NaN;

  console.log(`\n══ 질문 2. 점수는 거리의 대리변수인가 ══`);
  console.log(`   전체 상관 r = ${rAll.toFixed(2)}  (구간 길이가 섞인 값 — 높게 나오는 게 당연)`);
  console.log(`   구간 내 상관 r = ${rWithin.toFixed(2)}  ← 이게 낮아야 거리와 다른 걸 재는 것`);

  const perKm = rows.map((r) => r.base.score.total / (r.base.distance / 1000));
  console.log(
    `\n   km당 점수: 최소 ${Math.min(...perKm).toFixed(2)} / 중앙 ${median(perKm).toFixed(2)} / 최대 ${Math.max(...perKm).toFixed(2)}` +
      `  (${(Math.max(...perKm) / Math.min(...perKm)).toFixed(1)}배 차이)`,
  );
  console.log('');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
