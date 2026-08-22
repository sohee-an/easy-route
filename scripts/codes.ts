/**
 * 안내 코드 수집기 — 성격이 다른 경로를 여러 개 돌려 type 코드를 모은다.
 * 기획서 4.2 표의 빈칸(회전교차로 등)을 채우는 용도.
 *
 *   npm run codes
 */
import { fetchCandidates } from '../lib/kakao';
import { labelOf, weightOf } from '../lib/score';
import type { Coord } from '../lib/types';

try {
  process.loadEnvFile('.env');
} catch {}

/** 도심·고속·산길·회전교차로가 섞이도록 고른 구간 (좌표는 경도,위도) */
const ROUTES: Array<[string, Coord, Coord]> = [
  ['판교역→서울역 (고속 혼합)', { x: 127.1112, y: 37.3947 }, { x: 126.9707, y: 37.5547 }],
  ['여의도→잠실 (도심 강변)', { x: 126.924, y: 37.521 }, { x: 127.1, y: 37.513 }],
  ['제주공항→성산일출봉 (회전교차로)', { x: 126.493, y: 33.507 }, { x: 126.94, y: 33.458 }],
  ['세종청사→조치원 (회전교차로)', { x: 127.2591, y: 36.504 }, { x: 127.2965, y: 36.6008 }],
  ['강릉역→속초 (산길·국도)', { x: 128.899, y: 37.764 }, { x: 128.591, y: 38.207 }],
  ['부산역→해운대 (도심 고가)', { x: 129.0403, y: 35.1151 }, { x: 129.16, y: 35.163 }],
  ['수원역→에버랜드 (외곽)', { x: 127.0, y: 37.266 }, { x: 127.202, y: 37.294 }],
];

type Info = { count: number; samples: Set<string>; routes: Set<string> };

async function main() {
  const seen = new Map<number, Info>();

  const results = await Promise.all(
    ROUTES.map(async ([name, o, d]) => {
      try {
        const cands = await fetchCandidates(name, o, d, { alternatives: true });
        return { name, cands };
      } catch (e) {
        console.error(`  ✗ ${name}: ${(e as Error).message}`);
        return { name, cands: [] };
      }
    }),
  );

  for (const { name, cands } of results) {
    console.log(`✓ ${name} — 후보 ${cands.length}개`);
    for (const c of cands) {
      for (const g of c.guides) {
        const info = seen.get(g.type) ?? { count: 0, samples: new Set(), routes: new Set() };
        info.count += 1;
        if (info.samples.size < 3 && g.guidance) info.samples.add(g.guidance);
        info.routes.add(name.split(' ')[0]);
        seen.set(g.type, info);
      }
    }
  }

  const known = [...seen].filter(([t]) => weightOf(t) !== null).sort((a, b) => b[1].count - a[1].count);
  const unknown = [...seen].filter(([t]) => weightOf(t) === null).sort((a, b) => b[1].count - a[1].count);

  const show = (rows: typeof known) => {
    for (const [type, info] of rows) {
      const w = weightOf(type);
      const label = `${labelOf(type)}${w === null ? '' : `  (가중치 ${w})`}`;
      console.log(`\n  type ${String(type).padStart(3)}  ${String(info.count).padStart(4)}회  ${label}`);
      console.log(`        구간: ${[...info.routes].join(', ')}`);
      for (const s of info.samples) console.log(`        "${s}"`);
    }
  };

  console.log(`\n══ 미확인 코드 ${unknown.length}종 ══`);
  show(unknown);
  console.log(`\n══ 확인된 코드 ${known.length}종 ══`);
  show(known);
  console.log('');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
