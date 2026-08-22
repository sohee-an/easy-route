/**
 * 절제 실험 — 도로 등급 스케일과 골목 가산이 각각 무엇을 바꾸는지 따로 잰다.
 *
 * 경로는 한 번만 받아서 같은 원본을 네 설정으로 채점한다 (추가 호출 없음).
 * 보는 것은 점수 변화가 아니라 **추천이 바뀌는가**다. 점수만 흔들리고 순위가
 * 그대로면 사용자에게는 아무 일도 안 일어난 것이다.
 *
 *   npm run ablate
 */
import { getDirections, toCandidate } from '../lib/kakao';
import type { Candidate, Coord, Route, RouteOptions, ScoreOptions } from '../lib/types';

try {
  process.loadEnvFile('.env');
} catch {}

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

const CONFIGS: Array<{ name: string; opts: ScoreOptions }> = [
  { name: '기존', opts: { laneScaling: false, alleyPenalty: false } },
  { name: '+등급', opts: { laneScaling: true, alleyPenalty: false } },
  { name: '+골목', opts: { laneScaling: false, alleyPenalty: true } },
  { name: '둘다', opts: { laneScaling: true, alleyPenalty: true } },
];

const w = (s: string) => [...s].reduce((a, c) => a + (/[\uAC00-\uD7AF\u3000-\u303F]/.test(c) ? 2 : 1), 0);
const pad = (s: string, n: number) => s + ' '.repeat(Math.max(0, n - w(s)));
const padL = (s: string, n: number) => ' '.repeat(Math.max(0, n - w(s))) + s;

type Raw = { label: string; options: RouteOptions; route: Route };

async function main() {
  const fetched: Array<{ name: string; raws: Raw[] }> = [];

  for (const [name, o, d] of ROUTES) {
    const raws: Raw[] = [];
    for (const p of PLANS) {
      try {
        const res = await getDirections(o, d, p.options);
        res.routes
          .filter((r) => r.result_code === 0)
          .forEach((r, i) =>
            raws.push({ label: res.routes.length > 1 ? `${p.label}#${i + 1}` : p.label, options: p.options, route: r }),
          );
      } catch (e) {
        console.error(`  ✗ ${name} / ${p.label}: ${(e as Error).message}`);
      }
    }
    if (raws.length) fetched.push({ name, raws });
  }

  const scoreAll = (raws: Raw[], opts: ScoreOptions): Candidate[] =>
    raws.map((r) => toCandidate(r.label, r.options, r.route, opts));
  const bestOf = (cs: Candidate[]) => cs.reduce((a, b) => (b.score.total < a.score.total ? b : a));

  console.log(
    '\n' + pad('구간', 18) +
      CONFIGS.map((c) => padL(c.name, 9)).join('') +
      '   ' + pad('추천 (기존 → 둘다)', 26) + padL('골목', 8),
  );
  console.log('─'.repeat(92));

  let flipped = 0;
  const alleyRoutes: string[] = [];

  for (const { name, raws } of fetched) {
    const byCfg = CONFIGS.map((c) => scoreAll(raws, c.opts));
    const bests = byCfg.map(bestOf);
    const before = bests[0].label;
    const after = bests[3].label;
    const changed = before !== after;
    if (changed) flipped++;

    const alleyM = bests[3].score.alleyMeters;
    if (alleyM > 200) alleyRoutes.push(`${name} ${alleyM}m`);

    console.log(
      pad(name, 18) +
        bests.map((b) => padL(b.score.total.toFixed(1), 9)).join('') +
        '   ' + pad(changed ? `${before} → ${after}  ★` : before, 26) +
        padL(alleyM ? `${alleyM}m` : '—', 8),
    );
  }

  console.log(`\n══ 추천이 바뀐 구간: ${flipped}/${fetched.length} ══`);

  // 각 장치가 단독으로 무엇을 하는지
  for (const [idx, label] of [[1, '도로 등급 스케일'], [2, '골목 가산']] as const) {
    let changes = 0;
    for (const { raws } of fetched) {
      const a = bestOf(scoreAll(raws, CONFIGS[0].opts)).label;
      const b = bestOf(scoreAll(raws, CONFIGS[idx].opts)).label;
      if (a !== b) changes++;
    }
    console.log(`   ${label} 단독: ${changes}개 구간에서 추천 변경`);
  }

  if (alleyRoutes.length) console.log(`\n   골목 200m 이상 통과: ${alleyRoutes.join(', ')}`);
  console.log('');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
