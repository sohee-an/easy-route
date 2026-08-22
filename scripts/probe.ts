/**
 * 채점 검증 하네스 — 화면 없이 경로를 돌려보고 점수가 감각과 맞는지 본다.
 *
 *   npm run probe -- "판교역" "서울역"
 *   npm run probe -- "판교역" "서울역" --verbose
 *
 * 좌표를 직접 넣어도 된다: --  "127.111,37.394" "126.972,37.555"  (경도,위도)
 */
import { fetchCandidates, geocode } from '../lib/kakao';
import { topContributors } from '../lib/score';
import type { Candidate, Coord, RouteOptions } from '../lib/types';

try {
  process.loadEnvFile('.env');
} catch {
  // .env 가 없으면 실제 환경변수를 쓴다
}

const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const [originArg, destArg] = args.filter((a) => !a.startsWith('--'));

if (!originArg || !destArg) {
  console.error('사용법: npm run probe -- "<출발지>" "<도착지>" [--verbose]');
  process.exit(1);
}

/** 후보 조합 — 기획서 9장 미확인 항목(avoid=uturn, avoid 조합)도 여기서 같이 확인한다. */
const PLANS: Array<{ label: string; options: RouteOptions }> = [
  { label: '기본 RECOMMEND', options: { priority: 'RECOMMEND' } },
  { label: 'TIME', options: { priority: 'TIME' } },
  { label: 'DISTANCE', options: { priority: 'DISTANCE' } },
  { label: 'avoid=motorway', options: { avoid: ['motorway'] } },
  { label: 'avoid=uturn', options: { avoid: ['uturn'] } },
  { label: 'avoid=motorway|uturn', options: { avoid: ['motorway', 'uturn'] } },
  { label: 'alternatives', options: { alternatives: true } },
];

// ── 출력 헬퍼 (한글 폭 보정) ──────────────────────────────────────
const width = (s: string) =>
  [...s].reduce((w, c) => w + (/[\u1100-\u11FF\u3000-\u303F\uAC00-\uD7AF\uFF00-\uFF60]/.test(c) ? 2 : 1), 0);
const pad = (s: string, n: number) => s + ' '.repeat(Math.max(0, n - width(s)));
const padL = (s: string, n: number) => ' '.repeat(Math.max(0, n - width(s))) + s;
const km = (m: number) => `${(m / 1000).toFixed(1)}km`;
const min = (s: number) => `${Math.round(s / 60)}분`;

async function resolve(input: string): Promise<{ name: string; coord: Coord }> {
  const m = input.match(/^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/);
  if (m) {
    return { name: input, coord: { x: Number(m[1]), y: Number(m[2]) } };
  }
  const place = await geocode(input);
  return { name: `${place.name} (${place.roadAddress || place.address})`, coord: { x: place.x, y: place.y } };
}

function countOf(c: Candidate, type: number) {
  return c.score.counts[type] ?? 0;
}

async function main() {
  const [origin, destination] = await Promise.all([resolve(originArg), resolve(destArg)]);

  console.log(`\n출발  ${origin.name}  [${origin.coord.x}, ${origin.coord.y}]`);
  console.log(`도착  ${destination.name}  [${destination.coord.x}, ${destination.coord.y}]\n`);

  const failures: string[] = [];
  const settled = await Promise.all(
    PLANS.map(async (p) => {
      try {
        return await fetchCandidates(p.label, origin.coord, destination.coord, p.options);
      } catch (e) {
        failures.push(`${p.label} → ${(e as Error).message}`);
        return [];
      }
    }),
  );
  const candidates = settled.flat();

  if (candidates.length === 0) {
    console.error('후보를 하나도 못 받았습니다.');
    failures.forEach((f) => console.error('  ' + f));
    process.exit(1);
  }

  // ── 비교표 ──
  const nameW = Math.max(...candidates.map((c) => width(c.label)), 8);
  const head =
    pad('후보', nameW) + padL('거리', 9) + padL('시간', 7) + padL('통행료', 9) +
    padL('점수', 8) + padL('유턴', 6) + padL('좌회전', 8) + padL('왼쪽분기', 10) + padL('고속진출입', 12);
  console.log(head);
  console.log('─'.repeat(width(head)));

  const best = candidates.reduce((a, b) => (b.score.total < a.score.total ? b : a));
  for (const c of [...candidates].sort((a, b) => a.score.total - b.score.total)) {
    const hw = countOf(c, 10) + countOf(c, 8);
    console.log(
      pad((c === best ? '★ ' : '  ') + c.label, nameW) +
        padL(km(c.distance), 9) +
        padL(min(c.duration), 7) +
        padL(c.toll.toLocaleString() + '원', 9) +
        padL(c.score.total.toFixed(1), 8) +
        padL(String(countOf(c, 3)), 6) +
        padL(String(countOf(c, 1)), 8) +
        padL(String(countOf(c, 5)), 10) +
        padL(String(hw), 12),
    );
  }

  // ── 점수 기여 상위 지점 ──
  console.log('\n── 점수를 끌어올린 지점 ──');
  for (const c of candidates) {
    console.log(`\n[${c.label}]  총 ${c.score.total.toFixed(1)}점 / 채점된 안내 ${c.score.guideCount}개`);
    const rows = verbose ? c.score.hits : topContributors(c.score, 5);
    for (const h of rows) {
      const share = ((h.points / c.score.total) * 100).toFixed(0);
      const scale = h.laneScale !== 1 ? ` ×${h.laneScale}(${h.roadClass})` : '';
      console.log(
        `   ${padL(h.points.toFixed(1), 5)}점 (${padL(share + '%', 4)})  ` +
          pad(h.label, 20) +
          `간격 ${padL(h.distance + 'm', 7)}  ×${h.rush}${scale}  ` +
          `"${h.guidance}"`,
      );
    }
    if (c.score.alleyMeters) {
      console.log(
        `   ${padL(c.score.alleyPoints.toFixed(1), 5)}점         골목 ${c.score.alleyMeters}m  ` +
          c.score.alleyHits.slice(0, 3).map((a) => `${a.name}(${Math.round(a.meters)}m)`).join(', '),
      );
    }
  }

  // ── 미확인 코드 수집 (기획서 4.2 표 채우기용) ──
  const unknown = new Map<number, { guidance: string; count: number }>();
  for (const c of candidates) {
    for (const g of c.guides) {
      if (!c.score.unknownTypes.includes(g.type)) continue;
      const prev = unknown.get(g.type);
      unknown.set(g.type, { guidance: prev?.guidance ?? g.guidance, count: (prev?.count ?? 0) + 1 });
    }
  }
  if (unknown.size) {
    console.log('\n── 미확인 안내 코드 (표에 추가 필요) ──');
    for (const [type, info] of [...unknown].sort((a, b) => a[0] - b[0])) {
      console.log(`   type ${padL(String(type), 4)}  ${info.count}회  "${info.guidance}"`);
    }
  } else {
    console.log('\n미확인 안내 코드 없음.');
  }

  if (failures.length) {
    console.log('\n── 실패한 옵션 (그 자체가 데이터) ──');
    failures.forEach((f) => console.log('   ' + f));
  }

  console.log('');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
